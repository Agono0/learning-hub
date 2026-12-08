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
 * POST { action: 'join', code, peerDeviceId, peerName }
 *                                                   the guest that holds only the code, or the
 *                                                   `lhub-pair:` link carrying it, and so has no
 *                                                   session to name; the code is matched against
 *                                                   the live sessions in this process (#4456).
 * GET                                               the open session's snapshot, if any.
 *
 * A join adds no state: it finds the session by the code that session already holds, so nothing is
 * written and a restart still ends every open code, exactly as rule 5 says.
 */
import { z } from 'zod'
import {
  PAIRING_CODE_TTL_MS,
  PairingSession,
  type PairingFailureReason,
} from '@learning-hub/core/local-sync/pairing'
import {
  PAIRING_QR_MAX_LENGTH,
  PAIRING_QR_SCHEME,
  parsePairingQr,
} from '@learning-hub/core/local-sync/pairing-qr'
import { guidanceFor, isRetryable } from '@learning-hub/core/local-sync/pairing-failures'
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

/**
 * The guest side: a device that was shown a code, or handed the link that carries one, and has no
 * session id to name (#4456). The code is matched against the live sessions in this process, so
 * nothing about it is stored and a restart still ends every open pairing (DISC-031 rule 5).
 */
const joinSchema = z.object({
  action: z.literal('join'),
  /** The typed code, or the `lhub-pair:` link the showing device can hand over. */
  code: z.string().min(1).max(PAIRING_QR_MAX_LENGTH),
  peerDeviceId: z.string().min(1).max(128),
  peerName: z.string().min(1).max(80),
})

const bodySchema = z.discriminatedUnion('action', [
  startSchema,
  confirmSchema,
  cancelSchema,
  joinSchema,
])

/**
 * The one refusal shape both entry points answer with (DISC-036): the reason, the session the client
 * should keep drawing, the copy to show and whether trying again is worth it.
 */
function pairingFailure(reason: PairingFailureReason, session: PairingSession | null, now: number) {
  // A plain mismatch keeps the session open so the next entry is still compared; every other
  // refusal is terminal, and a terminal session is dropped rather than left to be matched again.
  if (session && reason !== 'mismatch') sessions.delete(session.sessionId)
  const status = reason === 'locked' ? 429 : reason === 'expired' ? 410 : 422
  return jsonError(status, `pairing_${reason}`, {
    reason,
    session: session ? session.snapshot(now) : null,
    guidance: guidanceFor(reason),
    retryable: isRetryable(reason),
  })
}

/**
 * The code is spent: write the pair, hand the secret to this process only, and end the session.
 * The row keeps an opaque reference, never the secret.
 */
function finishPairing(
  session: PairingSession,
  peerDeviceId: string,
  peerName: string,
  now: number,
) {
  const pairId = crypto.randomUUID()
  const peer = trustedPeersRepo.recordPairing({
    pairId,
    deviceId: peerDeviceId,
    displayName: peerName,
    keyRef: pairId,
    pairedAt: now,
  })
  const pairSecret = session.takePairSecret()
  // The passphrase stays in this process under the row's opaque reference; the row keeps only
  // the reference, so a session proof can be derived later without anything travelling.
  if (pairSecret) storePairKey(pairId, pairSecret)
  sessions.delete(session.sessionId)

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
}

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

  if (body.action === 'join') {
    const typed = body.code.trim()
    // A link carries the same short commitment the typed code is, and nothing else that matters
    // here: the instance name and the transport hints are advisory (DISC-033 rule 1). A payload
    // this build cannot read is answered as a wrong entry, so the guest is never told which part
    // of it was refused.
    const parsed = typed.startsWith(`${PAIRING_QR_SCHEME}:`) ? parsePairingQr(typed) : null
    const commitment = parsed === null ? typed : parsed.ok ? parsed.payload.commitment : null
    const session = commitment
      ? [...sessions.values()].find((open) => open.matches(commitment))
      : undefined
    if (!session || !commitment) return pairingFailure('mismatch', null, now)
    const outcome = session.confirm(commitment, now)
    if (outcome.type === 'failed') return pairingFailure(outcome.reason, session, now)
    return finishPairing(session, body.peerDeviceId, body.peerName, now)
  }

  const session = sessions.get(body.sessionId)
  if (!session) throw new ApiError(404, 'pairing session not found or already closed')

  if (body.action === 'cancel') {
    session.cancel()
    sessions.delete(body.sessionId)
    return Response.json({ ok: true, session: session.snapshot(now) })
  }

  const outcome = session.confirm(body.code, now)
  if (outcome.type === 'failed') return pairingFailure(outcome.reason, session, now)
  return finishPairing(session, body.peerDeviceId, body.peerName, now)
})
