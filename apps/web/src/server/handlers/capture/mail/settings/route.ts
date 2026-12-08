/**
 * /api/capture/mail/settings — the capture address, its aliases, the sender lists and held mail
 * (spec 17.07 CST-005, 17.04 EML-001..004, 17.12 WFD-007).
 *
 * GET  -> the whole section in one read: every address (the main one flagged), both sender lists
 *         with the item count a domain covers, held mail with its release and delete actions, the
 *         day's usage against the limits, and whether repeated refusals need reporting.
 * POST -> one action:
 *   { action: 'add-alias', label, tags?, destinationId? }  an alias with its own filing, up to the ten cap
 *   { action: 'revoke-address', id }             an address that stops accepting mail at once
 *   { action: 'add-rule', list, rule }           an address or a domain, validated before storing
 *   { action: 'remove-rule', list, rule }        which is what "unblock" does for the block list
 *   { action: 'release-held', id }               keep a held message: it becomes a capture and the row is marked released with the capture id
 *   { action: 'delete-held', id }                drop a held message's body and subject
 *
 * Every decision stays in `@learning-hub/core/capture/*`: `newAddress`, `canAddAlias`,
 * `inboundRefusal`, `ruleKind`, `domainCount`, `heldRows`, `heldCount`, `usageLine`, `unblock`,
 * `reportAbuse` and `rotationNoticeParams`. This route reads and writes rows for those answers.
 */
import { z } from 'zod'
import { createQuickCaptureOnce } from '@learning-hub/db/repos/power-tools'
import * as captureMailRepo from '@learning-hub/db/repos/capture-mail'
import { unblock, reportAbuse } from '@learning-hub/core/capture/abuse'
import {
  canAddAlias,
  canChangeMainAddress,
  inboundRefusal,
  newAddress,
  type CaptureAddress,
} from '@learning-hub/core/capture/addresses'
import { domainCount, heldRows, ruleKind } from '@learning-hub/core/capture/address-settings'
import {
  MAIL_DOMAIN,
  MAIL_ROTATION_GRACE_MS,
  rotateAddress,
  rotationNoticeParams,
} from '@learning-hub/core/capture/mail-address'
import {
  MAIL_INBOUND_FLAG,
  MAIL_INBOUND_SECRET_ENV,
  mailInboundLive,
} from '@learning-hub/core/capture/mail-live'
import { heldCount, usageLine } from '@learning-hub/core/capture/mail-limits'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['capture.read', 'capture.rules'],
} as const

const DAY_MS = 24 * 60 * 60 * 1000

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('add-alias'),
    label: z.string().min(1).max(60),
    tags: z.array(z.string().max(40)).max(5).default([]),
    /** A deck id as the destination picker spells it; null or absent files into the inbox. */
    destinationId: z.string().min(1).max(80).nullable().optional(),
  }),
  z.object({ action: z.literal('revoke-address'), id: z.string().min(1).max(80) }),
  z.object({ action: z.literal('rotate-address') }),
  z.object({ action: z.literal('create-address') }),
  z.object({
    action: z.literal('add-rule'),
    list: z.enum(['allow', 'block']),
    rule: z.string().min(1).max(200),
  }),
  z.object({
    action: z.literal('remove-rule'),
    list: z.enum(['allow', 'block']),
    rule: z.string().min(1).max(200),
  }),
  z.object({ action: z.literal('release-held'), id: z.number().int().positive() }),
  z.object({ action: z.literal('delete-held'), id: z.number().int().positive() }),
])

type Row = ReturnType<typeof captureMailRepo.addresses>[number]

/** The address row as the address rules read it. */
function asCaptureAddress(row: Row): CaptureAddress {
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

const full = (row: Row) => `${row.localPart}@${MAIL_DOMAIN}`

/**
 * The main address: the newest live address that is not inside a rotation grace period. An address
 * being rotated away keeps accepting mail for a day but is no longer the one to show or copy.
 */
const MAIN_LABEL = 'Main'

function mainRow(rows: Row[]): Row | null {
  const live = rows.filter(
    (row) => inboundRefusal(asCaptureAddress(row)).accept && row.expiresAt === null,
  )
  return live.find((row) => row.label === MAIN_LABEL) ?? live[live.length - 1] ?? null
}

/** A fresh address for the caller's own id, so a test can pass a fixed one. */
function freshAddress(input: {
  id: string
  label: string
  tags: string[]
  now: number
  destinationId?: string | null
}) {
  return newAddress({
    id: input.id,
    label: input.label,
    destinationId: input.destinationId ?? null,
    tags: input.tags,
    createdAt: input.now,
    random: () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32,
  })
}

/** A rule with the count it covers and the sender addresses behind that count (CAP-22). */
function ruleRow(rule: string, seen: string[]) {
  const { items } = domainCount(rule, seen)
  const suffix = `@${rule.trim().toLowerCase()}`
  return {
    rule,
    items,
    senders:
      items === 0 ? [] : seen.filter((sender) => sender.toLowerCase().endsWith(suffix)).sort(),
  }
}

function heldNotice(rows: Row[], held: ReturnType<typeof captureMailRepo.heldItems>) {
  const times = rows
    .map((row) => (row.lastNotifiedAt === null ? NaN : Date.parse(row.lastNotifiedAt)))
    .filter((at) => !Number.isNaN(at))
  if (times.length === 0 || held.length === 0) return null
  return { at: Math.max(...times), reason: held[held.length - 1].reason }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.read' })
  const now = Date.now()
  const rows = captureMailRepo.addresses()
  const mainId = mainRow(rows)?.id ?? null
  const lists = captureMailRepo.rules()
  const seen = captureMailRepo.senders()
  const held = captureMailRepo.heldItems()
  const usage = captureMailRepo.usageFor(mainId ?? '', '', now, -new Date(now).getTimezoneOffset())
  const abuse = reportAbuse(captureMailRepo.eventsSince(now - DAY_MS))

  return Response.json({
    addresses: rows.map((row) => ({
      id: row.id,
      address: full(row),
      label: row.label,
      tags: row.tags ?? [],
      destinationId: row.destinationId,
      main: row.id === mainId,
      revokedAt: row.revokedAt,
      createdAt: row.createdAt,
      // The end of a rotated-away address's grace period; null for an address that is not leaving.
      expiresAt: row.expiresAt,
    })),
    rules: {
      allow: lists.allow.map((rule) => ruleRow(rule, seen)),
      block: lists.block.map((rule) => ruleRow(rule, seen)),
    },
    held: heldRows(
      held.map((item) => ({
        id: String(item.id),
        sender: item.sender,
        subject: item.subject,
        receivedAt: Date.parse(item.receivedAt),
        reason: item.reason,
      })),
    ).rows,
    // Every row in `held` is still open, so each one counts as held.
    heldCount: heldCount(held.map(() => ({ releasedAt: null }))).count,
    // CAP-21: what the client needs to show the held-mail notice once. `at` is the newest time the
    // receiver decided a notice was due, `reason` the hold reason of the newest held message.
    heldNotice: heldNotice(rows, held),
    usage: usageLine(usage),
    abuse: { reported: abuse.reported, count: abuse.count },
    rotation: rotationNoticeParams(),
    aliasLimit: 10,
    senderCount: seen.length,
    // The same two answers the receiver reads, so the panel never offers an address that would not
    // take its mail.
    mailLive: mailInboundLive(process.env[MAIL_INBOUND_FLAG], process.env[MAIL_INBOUND_SECRET_ENV]),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, actionSchema)
  const now = Date.now()

  if (body.action === 'create-address') {
    if (mainRow(captureMailRepo.addresses()) !== null)
      return Response.json({ ok: false, code: 'already_exists' }, { status: 409 })
    const created = freshAddress({
      id: globalThis.crypto.randomUUID(),
      label: MAIN_LABEL,
      tags: [],
      now,
    })
    captureMailRepo.insertAddress({
      ownerId: principal.actorId,
      id: created.id,
      localPart: created.localPart,
      label: created.label,
      destinationId: created.destinationId,
      tags: created.tags,
      createdAt: created.createdAt,
    })
    return Response.json({ ok: true, address: `${created.localPart}@${MAIL_DOMAIN}` })
  }

  if (body.action === 'add-alias') {
    const rows = captureMailRepo.addresses().map(asCaptureAddress)
    if (body.label.trim().toLowerCase() === MAIN_LABEL.toLowerCase())
      return Response.json({ ok: false, code: 'reserved' }, { status: 400 })
    // The destination has to be a deck this workspace has; the tags are trimmed and deduplicated.
    const destinationId = body.destinationId ?? null
    if (destinationId !== null && !captureMailRepo.deckIds().includes(destinationId))
      return Response.json({ ok: false, code: 'unknown_destination' }, { status: 400 })
    const tags = [...new Set(body.tags.map((tag) => tag.trim()).filter((tag) => tag !== ''))]
    const allowed = canAddAlias(rows)
    if (!allowed.allowed)
      return Response.json({ ok: false, reason: allowed.reason }, { status: 409 })
    const created = newAddress({
      id: globalThis.crypto.randomUUID(),
      label: body.label,
      destinationId,
      tags,
      createdAt: now,
      random: () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32,
    })
    captureMailRepo.insertAddress({
      id: created.id,
      localPart: created.localPart,
      label: created.label,
      destinationId: created.destinationId,
      tags: created.tags,
      createdAt: created.createdAt,
    })
    return Response.json({ ok: true, address: `${created.localPart}@${MAIL_DOMAIN}` })
  }

  if (body.action === 'rotate-address') {
    const main = mainRow(captureMailRepo.addresses())
    if (main === null) return Response.json({ ok: false, code: 'not_found' }, { status: 404 })
    // Rule 7 of WFD-007: the main address changes once a day, and the old one keeps working for the
    // grace period afterwards so mail already in flight is not lost.
    const allowed = canChangeMainAddress(Date.parse(main.createdAt), now)
    if (!allowed.allowed)
      return Response.json(
        { ok: false, code: 'too_soon', nextChangeAt: allowed.nextChangeAt },
        { status: 429 },
      )
    const rotated = rotateAddress(
      { address: full(main), rotatedAt: Date.parse(main.createdAt) },
      Array.from(globalThis.crypto.getRandomValues(new Uint8Array(24))),
      now,
    )
    captureMailRepo.setExpiry(main.id, now + MAIL_ROTATION_GRACE_MS)
    const created = newAddress({
      id: globalThis.crypto.randomUUID(),
      label: main.label,
      destinationId: main.destinationId,
      tags: main.tags ?? [],
      createdAt: now,
      random: () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32,
    })
    captureMailRepo.insertAddress({
      id: created.id,
      localPart: created.localPart,
      label: created.label,
      destinationId: created.destinationId,
      tags: created.tags,
      createdAt: created.createdAt,
    })
    return Response.json({ ok: true, address: rotated.current, notice: rotated.notice })
  }

  if (body.action === 'revoke-address') {
    const changed = captureMailRepo.revokeAddress(body.id, now)
    if (!changed) return Response.json({ ok: false, code: 'not_found' }, { status: 404 })
    return Response.json({ ok: true })
  }

  if (body.action === 'add-rule') {
    const parsed = ruleKind(body.rule)
    if (parsed.kind === 'invalid')
      return Response.json({ ok: false, code: 'invalid' }, { status: 400 })
    captureMailRepo.addRule(body.list, parsed.value, now)
    return Response.json({ ok: true, rule: parsed.value })
  }

  if (body.action === 'remove-rule') {
    const lists = captureMailRepo.rules()
    const list = body.list === 'block' ? lists.block : lists.allow
    // `unblock` answers whether the entry was there; a block entry is what the panel's Unblock uses.
    const outcome = unblock(body.rule.trim().toLowerCase(), list)
    if (!outcome.removed) return Response.json({ ok: false, code: 'not_found' }, { status: 404 })
    captureMailRepo.removeRule(body.list, body.rule.trim().toLowerCase())
    return Response.json({ ok: true })
  }

  if (body.action === 'release-held') {
    const held = captureMailRepo.heldItem(body.id)
    if (held === null || held.deletedAt !== null)
      return Response.json({ ok: false, code: 'not_found' }, { status: 404 })
    // A row that is already released answers with the capture its release made, and it answers
    // before the body check: a release clears the stored body by design (#7958), so without this a
    // second press on a message that was kept successfully would come back as a refusal. A row
    // released before the body was cleared has no recorded capture, and the body check below is
    // then the honest answer for it.
    if (held.releasedAt !== null) {
      const prior = captureMailRepo.captureIdForMessage(held.addressId, held.messageId)
      if (prior !== null) return Response.json({ ok: true, captureId: prior })
    }
    // An old row with no stored body cannot become a capture: refuse with a code and leave the
    // row in place rather than marking it resolved.
    if (held.body.trim() === '')
      return Response.json({ ok: false, code: 'body_missing' }, { status: 409 })
    // The same path the receiver takes on acceptance: the stored body is the text, the subject is
    // the source title, the sender goes on the message row, and the release client id makes a
    // second press find the first capture instead of making a second one.
    const { capture } = createQuickCaptureOnce({
      text: held.body,
      sourceUrl: null,
      sourceTitle: held.subject,
      // The address's owner, not the person pressing release (#7725): a message released from hold and
      // the same message received live must end up owned by the same person. The fallback is the
      // releasing principal, for an address row that is gone or still carries no owner, because a
      // capture with no owner would be invisible to the person who just released it.
      ownerId: captureMailRepo.addressById(held.addressId)?.ownerId ?? principal.actorId,
      clientId: `mail-release:${held.id}`,
    })
    captureMailRepo.recordMessage({
      addressId: held.addressId,
      messageId: held.messageId,
      sender: held.sender,
      byteSize: held.byteSize,
      receivedAt: Date.parse(held.receivedAt),
      outcome: 'captured',
      captureId: capture.id,
    })
    // The receiver's `held` row already owns the primary key, so the insert above is a no-op for a
    // message that was held; this is the write that records the capture on the row that exists.
    captureMailRepo.setMessageCaptureId(held.addressId, held.messageId, capture.id)
    // An earlier press already marked the row: the capture above is the one that press made, so
    // the answer is the same either way.
    captureMailRepo.markHeldReleased(body.id, now)
    return Response.json({ ok: true, captureId: capture.id })
  }

  const deleted = captureMailRepo.markHeldDeleted(body.id, now)
  if (!deleted) return Response.json({ ok: false, code: 'not_found' }, { status: 404 })
  return Response.json({ ok: true })
})
