/**
 * @file index.ts
 * @description Signed request verification ladder rules (spec 25, PLAT-1003).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no crypto. Four rungs, in order: no credential headers is anonymous (rule 1); any credential
 * supplied but malformed, stale or not verifying is 401 with no downgrade (rule 2); a valid
 * signature from an unregistered key is 403 register-required (rule 3); a registered key yields the
 * identity from the `users` row (rule 4). Freshness uses core's window (rule 5).
 */
import { SIGNED_REQUEST_WINDOW_MS } from '../identity-crypto'

export type AuthRung = 'anonymous' | 'registered' | 401 | 403

export interface CredentialState {
  /** The three credential headers as read, null when absent. */
  key: string | null
  ts: string | null
  sig: string | null
  /** The headers parse as a well-formed credential. */
  shapeValid: boolean
  /** The timestamp is inside the signing window. */
  fresh: boolean
  /** The signature verifies against the key and payload. */
  verified: boolean
  /** The key has a `users` row. */
  registered: boolean
}

/** Which rung the request lands on. Supplying any credential opts into verification (rule 2). */
export function credentialRung(state: CredentialState): AuthRung {
  const supplied = state.key !== null || state.ts !== null || state.sig !== null
  if (!supplied) return 'anonymous'
  if (!state.key || !state.ts || !state.sig) return 401
  if (!state.shapeValid || !state.fresh || !state.verified) return 401
  if (!state.registered) return 403
  return 'registered'
}

/** Freshness inside core's signing window, measured in both directions (rule 5). */
export function isFresh(
  now: number,
  timestamp: number,
  windowMs = SIGNED_REQUEST_WINDOW_MS,
): boolean {
  return Math.abs(now - timestamp) <= windowMs
}

/** Bad credentials never degrade to anonymous (rule 2, notes). */
export function downgradesToAnonymous(): false {
  return false
}

/** The identity comes from the `users` row, never from the request (rule 4, acceptance 3). */
export function identityFromRequest(): false {
  return false
}
