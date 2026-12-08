/**
 * /api/hud/capture — the one write path for a capture.
 *
 * The HUD, the extension, the share sheet and the CLI all post here, so this route is where the
 * capture rules run instead of a bare insert (spec 17.6 CAP-001: every surface builds an input and
 * nothing writes an inbox row directly):
 *
 * - the version gate: a client that names its version is held to the two minor window and gets 426
 *   with the minimum when it is older (spec 17.8 CRL-003);
 * - normalization: the text is trimmed at the end and a `#top` fragment is dropped before anything
 *   is stored (CAP-002);
 * - the size and type table: a payload over its cap answers 413 with the cap from the table, and a
 *   type the kind does not allow answers 415 (CAP-012);
 * - the idempotency record: a repeat of the same input id returns the stored item, and different
 *   content under that id is a 409 (CRL-001);
 * - the cross-device merge: the same URL captured inside ten minutes is merged into the first item
 *   with the second body quoted and the tags unioned, and the answer says so quietly (CRL-004);
 * - the rate limit: the QCP-010 burst limit is enforced here too, so a client that skips the panel
 *   cannot skip it; over it the answer is 429 with Retry-After and nothing is stored (CAP-009 rule 3);
 * - the private window rule (CAP-27, CPA-005): a clip marked `privateContext` is stored with the mark,
 *   never merged with another item, and refused when it arrives as a sync replay;
 * - the failure taxonomy: every refusal carries one of the nine codes with its sentence, action and
 *   retryable flag (CRL-006).
 */
import { creationProvenance } from '@learning-hub/core/capture/provenance'
import { queryId, queryLimit } from '@/lib/query-params'
import { z } from 'zod'
import {
  deleteQuickCapture,
  listQuickCaptures,
  markQuickCaptureProcessed,
} from '@learning-hub/db/repos/power-tools'
import * as captureIntakeRepo from '@learning-hub/db/repos/capture-intake'
import * as captureRulesRepo from '@learning-hub/db/repos/capture-rules'
import { failureFor, type CaptureFailureCode } from '@learning-hub/core/capture/failure-taxonomy'
import { failureForStage } from '@learning-hub/core/capture/transaction'
import { isInputId, repeatOutcome, recordExpiry } from '@learning-hub/core/capture/idempotency'
import { canMerge, mergeCaptures, mergeNotice, mergedBody } from '@learning-hub/core/capture/merge'
import {
  contentHash,
  normalizeLink,
  normalizeText,
} from '@learning-hub/core/capture/normalize-input'
import {
  policyFor,
  rejectionMessage,
  typeAccepted,
  type PolicyKind,
} from '@learning-hub/core/capture/policy'
import {
  checkVersion,
  parseVersion,
  type ExtensionVersion,
} from '@learning-hub/core/capture/version'
import { DEDUPE_WINDOW_MS, dedupe } from '@learning-hub/core/capture/dedupe'
import { captureLimit, waitMessage } from '@learning-hub/core/capture/limits'
import { syncPrivateItem } from '@learning-hub/core/capture/access/private-context'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const captureSchema = z.object({
  text: z.string().min(1),
  sourceUrl: z.string().url().optional().or(z.literal('')),
  sourceTitle: z.string().optional(),
  /**
   * #7589: the name the item should carry, distinct from `sourceTitle`, which is where the text came
   * from. `core/watch/naming.ts` computes it; a caller that sends none gets the old behaviour.
   */
  title: z.string().max(300).optional(),
  tags: z.array(z.string()).optional(),
  /** Idempotency key from the offline outbox; a repeat returns the stored capture. */
  clientId: z.string().min(1).max(80).optional(),
  /** CRL-001: the client generated input id. A repeat of it returns the stored item. */
  inputId: z.string().min(1).max(80).optional(),
  /** CAP-012: the kind and the payload facts the size and type table needs. Older clients omit them. */
  kind: z.enum(['text', 'link', 'image', 'file', 'voice', 'scan']).optional(),
  surface: z.enum(['clipper', 'quick', 'share', 'drop', 'mail', 'scan', 'qr']).optional(),
  /** CAP-35: the app a share came from, read by the share sheet from the address. Stored once at creation. */
  sourceApp: z.string().max(120).optional(),
  mimeType: z.string().max(120).optional(),
  byteSize: z.number().int().nonnegative().optional(),
  /** CAP-27: the extension clipped this page from a private window. Older clients omit it. */
  privateContext: z.boolean().optional(),
  /** CAP-27: `sync` marks a replay from another device, which a private item may not take. */
  origin: z.enum(['device', 'sync']).optional(),
  /** CRL-003: the client's own version, when it sends one in the body rather than a header. */
  clientVersion: z.string().max(20).optional(),
  /**
   * CNV-001: what the page lost when the client converted it (`/api/capture/link` answers with this
   * shape). A capture typed by hand has none. The kinds are open: the converter owns the list, and a
   * kind this route has not heard of is a count to keep, not a reason to refuse the capture.
   */
  conversion: z
    .object({
      state: z.enum(['clean', 'lossy', 'degraded']),
      losses: z.record(z.string(), z.number().int().nonnegative()),
      sourceChars: z.number().int().nonnegative(),
      textChars: z.number().int().nonnegative(),
    })
    .optional(),
})

const updateCaptureSchema = z.object({
  id: z.number().int().positive(),
  processed: z.boolean(),
})

/**
 * The server's own version for the two minor window (CRL-003 rule 2).
 *
 * `LH_CAPTURE_SERVER_VERSION` exists so a test can stand on a newer server than the app build is;
 * otherwise the version baked at build time is the one compared, and a build that carries none
 * (vitest, a dev run) is read as 0.1.0, which accepts every client rather than refusing them all.
 */
function captureServerVersion(): ExtensionVersion {
  return (
    parseVersion(process.env.LH_CAPTURE_SERVER_VERSION ?? '') ??
    parseVersion(process.env.LH_APP_VERSION ?? '') ?? { major: 0, minor: 1, patch: 0 }
  )
}

/** One refusal in the taxonomy's shape: the code is logged, the sentence and action are shown. */
function refusal(
  code: CaptureFailureCode,
  status: number,
  extra: Record<string, unknown> = {},
): Response {
  const entry = failureFor(code)
  return Response.json(
    {
      ok: false,
      code,
      sentence: entry.sentence,
      action: entry.action,
      retryable: entry.retryable,
      ...extra,
    },
    { status },
  )
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 50, 100)
  const includeProcessed = url.searchParams.get('includeProcessed') === 'true'

  const captures = listQuickCaptures(limit, includeProcessed, {
    actorId: principal.actorId,
    isOwner: principal.isOwner,
  })
  return Response.json({
    ok: true,
    captures,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, captureSchema)
  const now = Date.now()
  const surface = body.surface ?? 'quick'
  const kind: PolicyKind = body.kind ?? (body.sourceUrl ? 'link' : 'text')

  // CRL-003 rules 1, 2 and 4: an older client is refused with the minimum it needs, and the
  // refusal is a sentence it can show rather than a silent failure.
  const clientVersionHeader = req.headers.get('x-extension-version') ?? body.clientVersion ?? null
  if (clientVersionHeader !== null) {
    const clientVersion = parseVersion(clientVersionHeader)
    if (clientVersion === null) return refusal('parse', 400, { field: 'clientVersion' })
    const gate = checkVersion(clientVersion, captureServerVersion())
    if (!gate.accepted)
      return refusal('auth', gate.status, { minimum: gate.minimum, template: gate.template })
  }

  // CAP-002: the text and the link are normalized before anything reads them, so the hash, the
  // stored body and the merge all see the same string.
  const text = normalizeText(body.text)
  const sourceUrl = body.sourceUrl ? normalizeLink(body.sourceUrl, false) : null

  // CAP-012 rules 2 and 3: a type the kind does not allow, then a size over the cap, and the cap
  // in the refusal comes from the table rather than a number written here.
  if (body.mimeType !== undefined && !typeAccepted(kind, body.mimeType))
    return refusal('type', 415, { kind, mimeType: body.mimeType })
  if (body.byteSize !== undefined) {
    const size = rejectionMessage(kind, body.byteSize)
    if (size?.over === true)
      return refusal('size', 413, { capBytes: size.capBytes, template: size.template })
  }
  if (policyFor(kind) === null) return refusal('type', 415, { kind })

  // CAP-27 rule 7: sync refuses a private marked item, with the message that says why. A clip posted
  // by the device that made it is the item's one home and is accepted; a replay from sync is not.
  const privateContext = body.privateContext === true
  // CAP-35: where it came from, written with the row and by no update path.
  const provenance = creationProvenance({ surface, appName: body.sourceApp ?? null })
  const origin = body.origin ?? (req.headers.get('x-capture-origin') === 'sync' ? 'sync' : 'device')
  if (privateContext && origin === 'sync') {
    const verdict = syncPrivateItem(true)
    if (!verdict.allowed)
      return Response.json(
        {
          ok: false,
          code: 'private_sync_refused',
          template: verdict.template,
          sentence: 'This item came from a private window and stays on the device that saved it.',
          retryable: false,
        },
        { status: 403 },
      )
  }

  // CRL-001 rules 2, 3 and 4: the input id is the idempotency key. A repeat answers with the item
  // it already made, different content under the same id is a conflict, and the record expires.
  // A client that predates the input id sends its own `clientId` for the same purpose, so that is
  // the key for those requests rather than a second mechanism beside this one.
  const hash = contentHash(text)
  const inputId = body.inputId ?? null
  if (inputId !== null && !isInputId(inputId)) return refusal('parse', 400, { field: 'inputId' })
  // The outbox sends the key as a header; a body client id is the same key from the same client.
  const clientId = body.clientId ?? req.headers.get('x-client-id')?.slice(0, 80) ?? null
  const idempotencyKey = inputId ?? clientId
  const recordFor = () =>
    idempotencyKey === null
      ? null
      : {
          inputId: idempotencyKey,
          contentHash: hash,
          clientVersion: clientVersionHeader,
          expiresAt: recordExpiry(now),
        }
  // CRL-002: the item and its record are written in one transaction. A throw rolls both back, the
  // answer names the failing stage with its CRL-006 code, and nothing half written stays behind.
  const storeOrRefuse = <T>(write: () => T): { value: T } | { refused: Response } => {
    try {
      return { value: write() }
    } catch (e) {
      console.error('[api] capture store failed, nothing was kept:', e)
      const stage = failureForStage('store')
      return {
        refused: refusal(stage.code, stage.status, { stage: 'store', template: stage.template }),
      }
    }
  }
  if (idempotencyKey !== null) {
    const record = captureIntakeRepo.findInputRecord(idempotencyKey)
    const repeat = repeatOutcome(record, hash, now)
    if (repeat.outcome === 'repeated' && repeat.itemId !== null) {
      const existing = captureIntakeRepo.findCapture(Number(repeat.itemId))
      if (existing !== null)
        return Response.json({ ok: true, capture: existing, duplicate: true, repeated: true })
    }
    if (repeat.outcome === 'conflict')
      return refusal('parse', 409, {
        error: 'That id was already used for different content.',
      })
  }

  // CAP-009 rule 3 and QCP-010: a burst over the limit is told when to retry. This sits after the
  // idempotency check so a repeat of an item already stored is answered, not counted as a burst.
  // The server has no device id, so the minute is counted for the account; free storage is the
  // device's to report, so it is passed as unlimited here.
  const limit = captureLimit(
    {
      lastMinute: captureIntakeRepo.countCapturesSince(now - 60_000),
      today: captureIntakeRepo.countCapturesSince(now - 24 * 60 * 60 * 1000),
      freeBytes: Number.MAX_SAFE_INTEGER,
    },
    kind === 'scan' ? 'image' : kind,
  )
  if (limit.kind === 'wait') {
    const wait = waitMessage(limit.retryAfterMs)
    const res = refusal('rate_limit', 429, {
      retryAfterMs: limit.retryAfterMs,
      template: wait.template,
      seconds: wait.seconds,
    })
    res.headers.set('retry-after', String(wait.seconds))
    return res
  }

  // CRL-004: two devices capturing the same page inside ten minutes make one item. `dedupe`
  // decides new, merge or ask from the normalized hash and the kind, and `canMerge` confirms the
  // window against the server clock, so a client with a skewed clock cannot merge late.
  if (sourceUrl !== null && !privateContext) {
    const recent = captureIntakeRepo.recentCapturesByUrl({
      url: sourceUrl,
      since: now - DEDUPE_WINDOW_MS,
    })
    const decision = dedupe(
      { hash: contentHash(sourceUrl), kind, surface, tags: body.tags ?? [], createdAt: now },
      recent.map((item) => ({
        id: String(item.id),
        hash: contentHash(item.sourceUrl ?? ''),
        kind,
        surfaces: [surface],
        tags: item.tags,
        createdAt: item.capturedAt,
        edited: item.edited,
      })),
    )
    if (decision.kind === 'merge') {
      const kept = recent.find((item) => String(item.id) === decision.intoId)
      if (kept !== undefined) {
        const first = {
          itemId: String(kept.id),
          url: sourceUrl,
          body: kept.text,
          tags: kept.tags,
          note: null,
          capturedAt: kept.capturedAt,
          source: 'unknown',
        }
        const second = {
          itemId: idempotencyKey ?? `${now}`,
          url: sourceUrl,
          body: text,
          tags: body.tags ?? [],
          note: null,
          capturedAt: now,
          source: surface,
        }
        if (canMerge(first, second, now)) {
          const { merged } = mergeCaptures(first, second)
          const stored = storeOrRefuse(() =>
            captureIntakeRepo.mergeCaptureWithRecord(
              {
                itemId: kept.id,
                text: mergedBody(merged),
                tags: merged.tags,
                mergedInputId: second.itemId,
                original: second,
              },
              recordFor(),
            ),
          )
          if ('refused' in stored) return stored.refused
          const updated = captureIntakeRepo.findCapture(kept.id)
          return Response.json({
            ok: true,
            capture: updated,
            merged: true,
            notice: mergeNotice(),
          })
        }
      }
    }
    if (decision.kind === 'ask') {
      // CAP-003 rule 3: past the window, or on an item the person already edited, the capture is
      // created and the answer names the item it may be a duplicate of so the person can decide.
      const stored = storeOrRefuse(() =>
        captureIntakeRepo.createCaptureWithRecord(
          {
            text,
            sourceUrl,
            sourceTitle: body.sourceTitle || null,
            title: body.title ?? null,
            ownerId: principal.actorId,
            tags: body.tags || [],
            clientId,
            conversion: body.conversion ?? null,
            privateContext,
            provenance,
          },
          recordFor(),
        ),
      )
      if ('refused' in stored) return stored.refused
      const { capture } = stored.value
      return Response.json({
        ok: true,
        capture,
        possibleDuplicateId: Number(decision.candidateId),
      })
    }
  }

  const stored = storeOrRefuse(() =>
    captureIntakeRepo.createCaptureWithRecord(
      {
        text,
        sourceUrl,
        sourceTitle: body.sourceTitle || null,
        title: body.title ?? null,
        ownerId: principal.actorId,
        tags: body.tags || [],
        clientId,
        conversion: body.conversion ?? null,
        privateContext,
        provenance,
      },
      recordFor(),
    ),
  )
  if ('refused' in stored) return stored.refused
  const { capture, duplicate } = stored.value
  if (duplicate) return Response.json({ ok: true, capture, duplicate: true })

  // Inbox rules (RLS-001): file the new capture before anyone sees it. A rule failure must not
  // lose the capture, so a throw here is logged and the capture stays unfilled (CRL-002 rule 2:
  // an enrichment failure keeps the one item pending, it never creates a second one).
  try {
    captureRulesRepo.applyRulesToCapture(capture.id)
  } catch (e) {
    console.error('[api] inbox rules failed for a new capture:', e)
  }

  return Response.json({
    ok: true,
    capture,
  })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, updateCaptureSchema)
  const success = markQuickCaptureProcessed(body.id, body.processed)

  return Response.json({
    ok: success,
  })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const url = new URL(req.url)
  const id = queryId(url.searchParams, 'id')
  if (id === null) {
    return Response.json({ ok: false, error: 'Valid id required' }, { status: 400 })
  }
  const deleted = deleteQuickCapture(id)
  return Response.json({ ok: deleted })
})
