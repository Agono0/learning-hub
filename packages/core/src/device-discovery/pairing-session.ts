/**
 * Pairing session lifecycle.
 *
 * A session starts when one device shows a code and ends when the other side
 * proves it knows that code. Every transition is a pure function over the
 * session value: the host stores the result, so a crash mid-pairing leaves a
 * state that can be resumed or expired instead of a half-written pairing.
 */
import { isWellFormedPairingCode } from './pairing-code'
import {
  DEFAULT_PAIRING_TTL_MS,
  MAX_PAIRING_ATTEMPTS,
  type DeviceDescriptor,
  type PairingSession,
  type PairingState,
} from './types'

export type PairingRefusal =
  | 'expired'
  | 'cancelled'
  | 'locked'
  | 'self_pairing'
  | 'not_awaiting_claim'
  | 'not_awaiting_confirmation'
  | 'peer_mismatch'

export type PairingResult =
  | { ok: true; session: PairingSession }
  | { ok: false; reason: PairingRefusal; session: PairingSession }

const toIso = (ms: number): string => new Date(ms).toISOString()

function terminalRefusal(state: PairingState): PairingRefusal | null {
  if (state === 'expired') return 'expired'
  if (state === 'cancelled') return 'cancelled'
  if (state === 'locked') return 'locked'
  return null
}

export interface CreatePairingSessionInput {
  sessionId: string
  code: string
  initiator: DeviceDescriptor
  nowMs: number
  ttlMs?: number
  maxAttempts?: number
}

export function createPairingSession(input: CreatePairingSessionInput): PairingSession {
  const ttlMs = input.ttlMs ?? DEFAULT_PAIRING_TTL_MS
  const maxAttempts = input.maxAttempts ?? MAX_PAIRING_ATTEMPTS
  if (input.sessionId.trim().length < 8) {
    throw new Error('pairing session ids are at least 8 characters')
  }
  if (!isWellFormedPairingCode(input.code)) {
    throw new Error('a pairing session needs a well-formed code')
  }
  if (!Number.isFinite(input.nowMs)) {
    throw new Error('nowMs must be a finite epoch millisecond value')
  }
  if (ttlMs <= 0) throw new Error('a pairing session needs a positive lifetime')
  if (maxAttempts <= 0) throw new Error('a pairing session needs at least one attempt')
  return {
    sessionId: input.sessionId.trim(),
    code: input.code.toUpperCase(),
    state: 'awaiting_claim',
    createdAt: toIso(input.nowMs),
    expiresAt: toIso(input.nowMs + ttlMs),
    attempts: 0,
    maxAttempts,
    initiator: input.initiator,
    peer: null,
    peerFingerprint: null,
  }
}

/**
 * Applies the clock. A session past its deadline becomes expired unless it
 * already reached a terminal state, which is what a host does before showing
 * or accepting anything.
 */
export function settlePairingSession(session: PairingSession, nowMs: number): PairingSession {
  if (session.state === 'paired' || session.state === 'cancelled' || session.state === 'locked') {
    return session
  }
  if (nowMs < Date.parse(session.expiresAt)) return session
  return { ...session, state: 'expired' }
}

export function isPairingOpen(session: PairingSession, nowMs: number): boolean {
  const current = settlePairingSession(session, nowMs)
  return current.state === 'awaiting_claim' || current.state === 'awaiting_confirmation'
}

export function pairingRemainingMs(session: PairingSession, nowMs: number): number {
  return Math.max(0, Date.parse(session.expiresAt) - nowMs)
}

/** The other device proves the code; exactly one peer can claim a session. */
export function claimPairingSession(
  session: PairingSession,
  input: { peer: DeviceDescriptor; nowMs: number },
): PairingResult {
  const current = settlePairingSession(session, input.nowMs)
  const refusal = terminalRefusal(current.state)
  if (refusal) return { ok: false, reason: refusal, session: current }
  if (current.state !== 'awaiting_claim') {
    return { ok: false, reason: 'not_awaiting_claim', session: current }
  }
  if (input.peer.deviceId === current.initiator.deviceId) {
    return { ok: false, reason: 'self_pairing', session: current }
  }
  return {
    ok: true,
    session: { ...current, state: 'awaiting_confirmation', peer: input.peer },
  }
}

/**
 * The user on both screens accepts. Confirming an already paired session with
 * the same fingerprint is a no-op success, so a retried request is safe.
 */
export function confirmPairingSession(
  session: PairingSession,
  input: { nowMs: number; peerFingerprint: string },
): PairingResult {
  const current = settlePairingSession(session, input.nowMs)
  const fingerprint = input.peerFingerprint.trim()
  if (current.state === 'paired') {
    if (current.peerFingerprint === fingerprint) return { ok: true, session: current }
    return { ok: false, reason: 'peer_mismatch', session: current }
  }
  const refusal = terminalRefusal(current.state)
  if (refusal) return { ok: false, reason: refusal, session: current }
  if (current.state !== 'awaiting_confirmation') {
    return { ok: false, reason: 'not_awaiting_confirmation', session: current }
  }
  if (fingerprint.length === 0) {
    throw new Error('a fingerprint is required to confirm a pairing')
  }
  return {
    ok: true,
    session: { ...current, state: 'paired', peerFingerprint: fingerprint },
  }
}

/** A wrong code counts against the session and locks it at the limit. */
export function recordPairingFailure(
  session: PairingSession,
  input: { nowMs: number },
): PairingSession {
  const current = settlePairingSession(session, input.nowMs)
  if (current.state !== 'awaiting_claim' && current.state !== 'awaiting_confirmation') {
    return current
  }
  const attempts = current.attempts + 1
  const state: PairingState = attempts >= current.maxAttempts ? 'locked' : current.state
  return { ...current, attempts, state }
}

/** The user backs out. A paired, expired or locked session keeps its state. */
export function cancelPairingSession(session: PairingSession, nowMs: number): PairingSession {
  const current = settlePairingSession(session, nowMs)
  if (current.state === 'paired' || current.state === 'expired' || current.state === 'locked') {
    return current
  }
  return { ...current, state: 'cancelled' }
}
