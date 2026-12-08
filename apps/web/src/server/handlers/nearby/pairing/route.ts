/**
 * /api/nearby/pairing (spec 26-local-sync DISC-031/032/034).
 *
 * One pairing attempt at a time, entirely in memory: the code, the attempt counter, the expiry
 * and the derived pair secret live in this process only, are never logged and never persisted
 * (DISC-031 rule 5). The server enforces the 120 second expiry and the five-attempt lockout on
 * every confirm, so a modified client cannot extend a window or reset the counter (rule 4).
 *
 * POST { action: 'start' }                          opens a session and returns the code once.
 * POST { action: 'confirm', sessionId, code, peerDeviceId, peerName }
 *                                                   the device that enters the code reports its own
 *                                                   stable identity; on success the pair is written.
 * POST { action: 'cancel', sessionId }              ends the session early.
 * GET                                               the open session's snapshot, if any.
 */
import { z } from 'zod'
import { PAIRING_CODE_TTL_MS } from '@learning-hub/core/local-sync/pairing'
import { guidanceFor, isRetryable } from '@learning-hub/core/local-sync/pairing-failures'
import { PairingSession } from '@learning-hub/core/local-sync/pairing'
import * as trustedPeersRepo from '@learning-hub/db/repos/trusted-peers'
import { ApiError, jsonError, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { requireOwnerPrincipal } from '../access'
import { storePairKey } from '@/server/nearby/pair-keys'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/**
 * Live sessions for this process. Cleared on restart by design: a restart invalidates every
 * open code rather than resuming one from storage.
 */
const sessions = new Map<string, PairingSession>()

/**
 * An expired session is dropped on read (GET), but kept for a short grace so a late confirm
 * gets the honest 410 "expired" answer instead of a bare 404, then it goes too.
 */
const EXPIRED_SESSION_GRACE_MS = 10 * 60_000

function pruneExpired(now: number, graceMs = 0): void {
  for (const [id, session] of sessions) {
    if (!session.isOpen || now >= session.expiresAt + graceMs) sessions.delete(id)
  }
}

const startSchema = z.object({ action: z.literal('start') })

const confirmSchema = z.object({
  action: z.literal('confirm'),
  sessionId: z.string().min(1).max(64),
  code: z.string().min(1).max(32),
  /** The confirming device's own stable id and advertised name (DISC-034 rule 2). */
  peerDeviceId: z.string().min(1).max(128),
  peerName: z.string().min(1).max(80),
})

const cancelSchema = z.object({
  action: z.literal('cancel'),
  sessionId: z.string().min(1).max(64),
})

const bodySchema = z.discriminatedUnion('action', [startSchema, confirmSchema, cancelSchema])

export const GET = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.read' })
  const now = Date.now()
  pruneExpired(now)
  const [session] = [...sessions.values()]
  return Response.json({ ok: true, session: session ? session.snapshot(now) : null })
})

export const POST = withRoute(async (req: Request) => {
  // A key authenticates reads within its scopes; it does not authenticate a device pairing. The code
  // this route mints is what binds a new device to the account, so this is a session and nothing
  // else, the same rule the api-keys routes hold.
  const principal = requireSessionOnly(req, {
    capability: 'content.edit',
    message: 'Pairing a device is not a key action. Use a signed-in session.',
  })
  const body = await readJson(req, bodySchema)
  const now = Date.now()
  pruneExpired(now, EXPIRED_SESSION_GRACE_MS)

  if (body.action === 'start') {
    // One live code at a time: a new attempt replaces any earlier one, so a dismissed sheet
    // cannot leave a usable code behind.
    for (const id of sessions.keys()) sessions.delete(id)
    const session = PairingSession.start({ now, ttlMs: PAIRING_CODE_TTL_MS })
    sessions.set(session.sessionId, session)
    return Response.json({ ok: true, session: session.snapshot(now) })
  }

  const session = sessions.get(body.sessionId)
  if (!session) throw new ApiError(404, 'pairing session not found or already closed')

  if (body.action === 'cancel') {
    session.cancel()
    sessions.delete(body.sessionId)
    return Response.json({ ok: true, session: session.snapshot(now) })
  }

  const outcome = session.confirm(body.code, now)
  if (outcome.type === 'failed') {
    const snapshot = session.snapshot(now)
    if (outcome.reason !== 'mismatch') sessions.delete(body.sessionId)
    const status = outcome.reason === 'locked' ? 429 : outcome.reason === 'expired' ? 410 : 422
    return jsonError(status, `pairing_${outcome.reason}`, {
      reason: outcome.reason,
      session: snapshot,
      // DISC-036: the client shows the copy and the next action this failure calls for,
      // instead of inventing its own, so both devices tell the same story.
      guidance: guidanceFor(outcome.reason),
      retryable: isRetryable(outcome.reason),
    })
  }

  // Confirmed: the code is spent and the session dies here. The pair secret stays in memory
  // only; key storage belongs to the platform bridge, and the row keeps an opaque reference.
  const pairId = crypto.randomUUID()
  const peer = trustedPeersRepo.recordPairing({
    pairId,
    deviceId: body.peerDeviceId,
    displayName: body.peerName,
    keyRef: pairId,
    pairedAt: now,
  })
  const pairSecret = session.takePairSecret()
  // The passphrase stays in this process under the row's opaque reference; the row keeps only
  // the reference, so a session proof can be derived later without anything travelling.
  if (pairSecret) storePairKey(pairId, pairSecret)
  sessions.delete(body.sessionId)

  return Response.json({
    ok: true,
    peer: {
      pairId: peer.pairId,
      deviceId: peer.deviceId,
      displayName: peer.displayName,
      alias: peer.alias,
      pairedAt: peer.pairedAt,
      lastSyncAt: peer.lastSyncAt,
      revokedAt: peer.revokedAt,
    },
  })
})
