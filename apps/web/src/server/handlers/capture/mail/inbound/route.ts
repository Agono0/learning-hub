/**
 * POST /api/capture/mail/inbound — one message, delivered by the mail provider to a capture
 * address (spec 17.04 EML-001..004, 17.12 WFD-007, WFD-008).
 *
 * ## The provider contract
 *
 * The provider POSTs one JSON object per message:
 *
 * ```
 * {
 *   "to": "k7f3nq2xr4tb6mza5dcy7hwe@in.learninghub.app",
 *   "from": "sender@example.com",
 *   "messageId": "<the provider's own id>",
 *   "subject": "...",
 *   "text": "the plain text part, or empty",
 *   "html": "the html part, or null",
 *   "attachments": [{ "name": "...", "mimeType": "...", "byteSize": 1234 }],
 *   "sizeBytes": 48213,
 *   "headers": { "list-unsubscribe": "..." }
 * }
 * ```
 *
 * `to` is the full address, `messageId` is the duplicate key, `sizeBytes` is the size the provider
 * accepted, and `headers` carries only the few headers a rule reads. Attachment bytes are never
 * posted: the receiver stores the body and the attachment names, and the provider keeps the files.
 *
 * What authenticates a call: the provider shared secret (`x-capture-mail-secret`), compared in
 * constant time. That is the one credential. The other header (`x-capture-mail-token`) is compared
 * with the local part of the recipient the caller names in the body, so it is derived from the
 * request and proves nothing beyond it: it only refuses a call whose header and recipient disagree.
 * A call missing either header, or carrying a wrong one, is refused with the same code and no
 * detail.
 *
 * What bounds the address, and its two limits: the local part is 24 characters from a 33-character
 * alphabet, drawn with a random source and never derived from a name or counter (`newAddress` in
 * `packages/core/src/capture/addresses.ts`; reasoning on record in 2d6e3ac6b, 035ed1396 and
 * 232daf7c0). So holding the secret does not let a caller find an address by trying. Limit one:
 * a correspondent who already holds an address knows it, so the format resists enumeration, not
 * disclosure. Limit two: the check below only refuses a stored row that is not in the issued
 * format; it is a conformance check, not a measure of guessability, and it does not make an address
 * secret. The same test runs ahead of a deploy in `scripts/check-capture-address-format.ts`, which
 * names the rows and writes nothing.
 *
 * ## The flag
 *
 * Off unless `CAPTURE_MAIL_INBOUND=on`. Off, this path answers 404 like any path that does not
 * exist. On with no `CAPTURE_MAIL_INBOUND_SECRET` in the environment, it refuses every call (503):
 * a half-configured deployment stores nothing rather than trusting an empty secret.
 *
 * ## Order of checks
 *
 * The flag and the configured secret, the two credentials, the per-address and per-sender rate
 * limits, the size cap before any parse, then the address, the duplicate message id, the block
 * list, the body rules, the limits. Over a limit the message is held, never bounced and never
 * counted as a capture. Refusals carry a machine `code` and never stored content or a stack trace.
 */
import { z } from 'zod'
import { createQuickCaptureOnce } from '@learning-hub/db'
import { captureMailRepo } from '@learning-hub/db'
import {
  aliasFiling,
  inboundRefusal,
  isIssuedLocalPart,
  type CaptureAddress,
} from '@learning-hub/core/capture/addresses'
import { creationProvenance } from '@learning-hub/core/capture/provenance'
import { normalizeFolder } from '@learning-hub/core/capture/folders-tags'
import { blockedSender } from '@learning-hub/core/capture/abuse'
import { classifyEmail, oversizeResponse } from '@learning-hub/core/capture/email-rules'
import { afterGrace, MAIL_DOMAIN } from '@learning-hub/core/capture/mail-address'
import {
  MAIL_INBOUND_FLAG,
  MAIL_INBOUND_SECRET_ENV,
  mailInboundOn,
  mailInboundSecretSet,
} from '@learning-hub/core/capture/mail-live'
import { allowListNotice, mailLimit } from '@learning-hub/core/capture/mail-limits'
import {
  mailStaysInert,
  plainMailLinks,
  storedMailBody,
} from '@learning-hub/core/capture/mail-policy'
import { plainText } from '@learning-hub/core/convert/html'
import { constantTimeEqual } from '@learning-hub/core/crypto-sync'
import { createInboundRateTracker, hashPathToken } from '@learning-hub/core/webhooks/inbound'
import { ApiError, readBoundedBodyText, withRoute } from '@/lib/api'

// The flag and the secret live in `@learning-hub/core/capture/mail-live`, the one place both this
// route and the settings route read them; they stay exported here for the callers that know them.
export { MAIL_INBOUND_FLAG, MAIL_INBOUND_SECRET_ENV }
export const MAIL_TOKEN_HEADER = 'x-capture-mail-token'
export const MAIL_SECRET_HEADER = 'x-capture-mail-secret'

/**
 * The cap on the provider's JSON, checked before any parse. It carries the text and the attachment
 * list, not the attachment bytes, so one message fits well inside it.
 */
export const MAIL_INBOUND_MAX_BODY_BYTES = 1024 * 1024

/** The largest single message the receiver accepts, before the daily limits apply. */
export const MAIL_MESSAGE_MAX_BYTES = 25 * 1024 * 1024

/** Per address and per sender, per minute. The daily and hourly limits are the product's; these
 * stop a flood of refusals before any row is read. */
const MAIL_SOURCE_RATE = { perTokenPerMinute: 30, overallPerMinute: 600 }

const mailSchema = z.object({
  to: z.string().min(3).max(320),
  from: z.string().min(3).max(320),
  messageId: z.string().min(1).max(400),
  subject: z.string().max(2_000).default(''),
  text: z.string().max(400_000).default(''),
  html: z.string().max(400_000).nullable().default(null),
  attachments: z
    .array(
      z.object({
        name: z.string().max(300),
        mimeType: z.string().max(160),
        byteSize: z.number().int().nonnegative(),
      }),
    )
    .max(50)
    .default([]),
  sizeBytes: z.number().int().nonnegative().default(0),
  headers: z.record(z.string(), z.string()).default({}),
})

type MailBody = z.infer<typeof mailSchema>

/** One tracker per process, per address and per sender, shared by every call this worker answers. */
const addressRate = createInboundRateTracker()
const sourceRate = createInboundRateTracker(MAIL_SOURCE_RATE)

/** A refusal is a code and nothing else: never stored content, never a stack trace. */
function refuse(status: number, code: string): Response {
  return Response.json({ code }, { status })
}

function isOn(): boolean {
  return mailInboundOn(process.env[MAIL_INBOUND_FLAG])
}

function configuredSecret(): string {
  return process.env[MAIL_INBOUND_SECRET_ENV] ?? ''
}

function localPartOf(address: string): string {
  const at = address.indexOf('@')
  return at < 0 ? '' : address.slice(0, at)
}

function domainOf(address: string): string {
  const at = address.indexOf('@')
  return at < 0 ? '' : address.slice(at + 1).toLowerCase()
}

/** The address row as the address rules read it. */
function asCaptureAddress(row: {
  id: string
  localPart: string
  label: string
  destinationId: string | null
  tags: string[]
  revokedAt: string | null
  createdAt: string
}): CaptureAddress {
  return {
    id: row.id,
    localPart: row.localPart,
    label: row.label,
    destinationId: row.destinationId,
    tags: row.tags ?? [],
    revokedAt: row.revokedAt === null ? null : Date.parse(row.revokedAt),
    createdAt: Date.parse(row.createdAt),
  }
}

/** Rule 6 of WFD-008: an HTML-only body goes through the converter, images and all. */
const convertHtml = (html: string) => ({
  text: plainText(html),
  lossReport: /<img\b/i.test(html) ? ['remote-images-blocked'] : [],
})

function countRemoteImages(html: string | null): number {
  return html === null ? 0 : (html.match(/<img\b/gi) ?? []).length
}

export const POST = withRoute(async (req: Request) => {
  // Off is 404: an address that is not live yet does not announce itself.
  if (!isOn()) return refuse(404, 'not_found')

  const secret = configuredSecret()
  if (!mailInboundSecretSet(secret)) return refuse(503, 'not_configured')

  // Both credentials, or nothing. The answer is the same for a missing token, a missing secret and
  // a wrong one, so a guesser learns nothing from the difference.
  const token = req.headers.get(MAIL_TOKEN_HEADER) ?? ''
  const providedSecret = req.headers.get(MAIL_SECRET_HEADER) ?? ''
  if (token === '' || providedSecret === '') return refuse(401, 'refused')
  if (!constantTimeEqual(providedSecret, secret)) return refuse(401, 'refused')

  const now = Date.now()
  if (addressRate.check(hashPathToken(token), now) === 'refuse') return refuse(429, 'rate_limited')

  // The cap comes before the parse, so a large body is never handed to the JSON reader.
  let bodyText: string
  try {
    bodyText = await readBoundedBodyText(req, MAIL_INBOUND_MAX_BODY_BYTES)
  } catch (err) {
    if (err instanceof ApiError && err.status === 413) return refuse(413, 'too_large')
    throw err
  }
  let body: MailBody
  try {
    body = mailSchema.parse(JSON.parse(bodyText))
  } catch {
    return refuse(400, 'bad_request')
  }

  // The token has to be the one issued for the address the provider says it delivered to.
  if (!constantTimeEqual(token, localPartOf(body.to))) return refuse(401, 'refused')

  if (sourceRate.check(hashPathToken(body.from), now) === 'refuse') {
    captureMailRepo.recordEvent('burst', now)
    return refuse(429, 'rate_limited')
  }

  // An address we never issued, one that was revoked, and one rotated away past its grace all get
  // the same refusal, and it names no account.
  const row =
    domainOf(body.to) === MAIL_DOMAIN
      ? captureMailRepo.addressByLocalPart(localPartOf(body.to))
      : null
  if (row === null) return refuse(404, 'no_address')
  if (row.expiresAt !== null && afterGrace(Date.parse(row.expiresAt), now).reject)
    return refuse(404, 'no_address')
  // A stored row that is not in the issued format (a hand insert, an import) is refused like an
  // address never issued: the same code, so the answer does not say which case it was.
  if (!isIssuedLocalPart(row.localPart)) return refuse(404, 'no_address')
  const address = asCaptureAddress(row)
  if (!inboundRefusal(address).accept) return refuse(404, 'no_address')

  // Rule 5 of WFD-008: the message id is the key, so a duplicate delivery is a no-op.
  if (captureMailRepo.seenMessage(address.id, body.messageId)) {
    return Response.json({ ok: true, accepted: true, duplicate: true, held: false })
  }

  // A blocked sender is bounced at the server and nothing is stored.
  const lists = captureMailRepo.rules()
  if (blockedSender(body.from, lists.block).kind === 'bounce') {
    captureMailRepo.recordEvent('blocked-sender', now)
    return Response.json({ ok: true, accepted: false, code: 'blocked' })
  }

  // Rules 1, 2, 3, 6, 7 and 9: the body rules in one pass. An oversized message is refused and the
  // sender is told nothing.
  const verdict = classifyEmail(
    {
      messageId: body.messageId,
      subject: body.subject,
      bodyText: body.text,
      bodyHtml: body.html,
      quotedHistory: '',
      attachments: body.attachments,
      remoteImages: countRemoteImages(body.html),
      sizeBytes: body.sizeBytes,
      maxBytes: MAIL_MESSAGE_MAX_BYTES,
      hasUnsubscribeFooter: 'list-unsubscribe' in body.headers,
      signatureOnly: body.text.trim() === '' && body.html === null && body.attachments.length === 0,
      plainText: body.html === null,
    },
    convertHtml,
  )
  if (verdict.action === 'refuse') {
    if (verdict.reason === 'too_large') return refuse(413, oversizeResponse().reason)
    // A signature with nothing to keep is accepted and dropped: nothing to store, nothing to bounce.
    return Response.json({ ok: true, accepted: false, code: 'signature_only' })
  }

  // EML-005: mail is untrusted text, and this is the boundary where that is decided. The body is
  // stored exactly as it arrived, links in it are plain and never prefetched, and nothing in it
  // runs: no automation, no script. Taking the three answers here means a later change that starts
  // acting on a mail body has to contradict one of them in this file rather than somewhere else.
  const inert = storedMailBody(verdict.body)
  const links = plainMailLinks(inert.stored)
  const effects = mailStaysInert()
  if (inert.executed !== false || links.prefetched !== 0 || effects.automation !== false) {
    // A bug in this file, not a situation a sender can cause: one of the policy answers stopped
    // saying what it says. Do NOT make this pass by editing the expected values above; the answers
    // are the guarantee. The sender gets the same neutral refusal as everywhere else, and the
    // reason is recorded for the owner.
    captureMailRepo.recordEvent('policy-violated', now)
    return refuse(500, 'refused')
  }

  // Over a limit the message is held whole, in its own table, and is never a capture.
  const usage = captureMailRepo.usageFor(
    address.id,
    body.from,
    now,
    -new Date(now).getTimezoneOffset(),
  )
  const limit = mailLimit(usage, body.sizeBytes)
  if (limit.kind === 'hold') {
    captureMailRepo.hold({
      addressId: address.id,
      messageId: body.messageId,
      sender: body.from,
      subject: body.subject,
      body: inert.stored,
      byteSize: body.sizeBytes,
      reason: limit.reason,
      receivedAt: now,
    })
    captureMailRepo.recordMessage({
      addressId: address.id,
      messageId: body.messageId,
      sender: body.from,
      byteSize: body.sizeBytes,
      receivedAt: now,
      outcome: 'held',
      captureId: null,
    })
    // CAP-21: an allow-listed sender who hit a limit is worth one notice a day. The server cannot
    // show it (the notification belongs to the client worker), so it records the time here and the
    // settings read hands it, with the held count, to the client. No message content is involved.
    const notice = allowListNotice(
      body.from,
      lists.allow,
      captureMailRepo.lastNotifiedAt(address.id),
      now,
    )
    if (notice.notify) captureMailRepo.recordNotified(address.id, now)
    return Response.json({ ok: true, accepted: true, duplicate: false, held: true })
  }

  // Rule 2 of WFD-007: an alias files itself through its destination and tags. The destination is
  // applied when the item is accepted, so the capture carries the tags and the sender is on the
  // message row that points at it, under the alias's own address id. A quick capture has one
  // filing field, its folder, so a deck destination files the capture under the deck's name. A
  // destination that no longer exists (deck deleted) leaves the item in the inbox.
  const filing = aliasFiling(address, 'inbox')
  const deck =
    filing.destinationId === 'inbox' ? null : captureMailRepo.deckName(filing.destinationId)
  const folder = deck === null ? null : normalizeFolder(deck.replace(/\//g, ' '))
  const { capture, duplicate } = createQuickCaptureOnce({
    text: inert.stored,
    sourceUrl: null,
    sourceTitle: body.subject,
    tags: filing.tags,
    clientId: `mail:${body.messageId}`.slice(0, 80),
    // CAP-35: the sender address and nothing of the headers, written once at creation.
    provenance: creationProvenance({ surface: 'mail', sender: body.from }),
  })
  if (!duplicate) {
    if (folder !== null && folder.ok) captureMailRepo.fileCaptureUnder(capture.id, folder.path)
    captureMailRepo.recordMessage({
      addressId: address.id,
      messageId: body.messageId,
      sender: body.from,
      byteSize: body.sizeBytes,
      receivedAt: now,
      outcome: 'captured',
      captureId: capture.id,
    })
  }
  return Response.json({ ok: true, accepted: true, duplicate, held: false })
})
