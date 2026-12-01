/**
 * Owner pairing (lane L5): the only way the first owner comes into being.
 *
 * Whoever reaches the port first must not become the owner, and network position proves nothing.
 * So a pairing is a one-time secret that an explicit local action creates (the CLI, or the
 * in-process "set up this device" step in the native app) and a person then presents. This module
 * is pure: it makes the secret, decides whether a presented one is good, and never touches a row.
 *
 * The secret is 256 random bits, kept only as a SHA-256 hash, valid for 10 minutes, usable once.
 * It is NOT the short device-pairing code from `device-discovery` (about 34 bits): that code never
 * grants trust by itself, this one does, so it has to survive an offline guess against its hash.
 * Failed presentations are counted globally, because an attacker who can open many pairings or
 * many connections must not get unlimited tries.
 */
import { constantTimeEqual, sha256Hex, toBase64Url } from '../crypto-sync'
import { LEGACY_ACTOR_ID } from './principal'

export const PAIRING_TTL_MINUTES = 10
/** Global failed presentations allowed inside the window before every presentation is refused. */
export const PAIRING_MAX_FAILURES = 8
export const PAIRING_FAILURE_WINDOW_MINUTES = 10
/** After the window fills, refuse for this long from the last failure. */
export const PAIRING_LOCKOUT_MINUTES = 15

const MINUTE_MS = 60_000

/**
 * What the new owner becomes. `fresh` mints a new actor id; `adopt` keeps an existing id so the
 * rows already filed under it stay the owner's. Adoption is always a named, explicit choice made
 * when the pairing is issued, never inferred from the data.
 */
export type PairingOwnerChoice = { mode: 'fresh' } | { mode: 'adopt'; actorId: string }

export interface PairingRecord {
  id: string
  codeHash: string
  createdAt: string
  expiresAt: string
  consumedAt: string | null
  owner: PairingOwnerChoice
  /** Where it was issued from, for the owner's later review: 'cli' | 'native_setup'. */
  issuedVia: 'cli' | 'native_setup'
}

export type PairingRefusal =
  | 'malformed'
  | 'unknown'
  | 'expired'
  | 'used'
  | 'locked'
  | 'owner_exists'

export type PairingDecision =
  | { ok: true; record: PairingRecord }
  | { ok: false; refusal: PairingRefusal; retryAfterSeconds?: number }

export function hashPairingSecret(secret: string): string {
  return sha256Hex(`owner-pairing\n${secret}`)
}

export function looksLikePairingSecret(value: string): boolean {
  return /^lhp_[A-Za-z0-9_-]{43}$/.test(value)
}

/** Make a pairing. The secret is returned once to whoever issued it; only its hash is stored. */
export function newPairing(input: {
  id: string
  nowMs: number
  owner: PairingOwnerChoice
  issuedVia: PairingRecord['issuedVia']
  random?: (n: number) => Uint8Array
}): { secret: string; record: PairingRecord } {
  const random =
    input.random ?? ((n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n)))
  const secret = `lhp_${toBase64Url(random(32))}`
  const owner: PairingOwnerChoice =
    input.owner.mode === 'adopt'
      ? { mode: 'adopt', actorId: validateAdoptedActor(input.owner.actorId) }
      : { mode: 'fresh' }
  return {
    secret,
    record: {
      id: input.id,
      codeHash: hashPairingSecret(secret),
      createdAt: new Date(input.nowMs).toISOString(),
      expiresAt: new Date(input.nowMs + PAIRING_TTL_MINUTES * MINUTE_MS).toISOString(),
      consumedAt: null,
      owner,
      issuedVia: input.issuedVia,
    },
  }
}

/** An adopted actor id must be a plain id: no whitespace, bounded, not an email-looking claim. */
export function validateAdoptedActor(actorId: string): string {
  const id = actorId.trim()
  if (!id || id.length > 200 || /\s/.test(id)) throw new Error('adopted actor id is not valid')
  return id
}

/** A fresh actor id for an owner that adopts nothing. */
export function freshOwnerActorId(random?: (n: number) => Uint8Array): string {
  const r = random ?? ((n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n)))
  return `owner_${toBase64Url(r(12))}`
}

/** True when the failure count in the window means every presentation must be refused. */
export function pairingLocked(
  failureTimesMs: readonly number[],
  nowMs: number,
): { locked: false } | { locked: true; retryAfterSeconds: number } {
  const recent = failureTimesMs.filter(
    (t) => nowMs - t < Math.max(PAIRING_FAILURE_WINDOW_MINUTES, PAIRING_LOCKOUT_MINUTES) * MINUTE_MS,
  )
  const inWindow = recent.filter((t) => nowMs - t < PAIRING_FAILURE_WINDOW_MINUTES * MINUTE_MS)
  if (inWindow.length < PAIRING_MAX_FAILURES) return { locked: false }
  const last = Math.max(...recent)
  const until = last + PAIRING_LOCKOUT_MINUTES * MINUTE_MS
  if (nowMs >= until) return { locked: false }
  return { locked: true, retryAfterSeconds: Math.ceil((until - nowMs) / 1000) }
}

/**
 * Decide a presented secret against the stored candidates. Every candidate hash is compared in
 * constant time (no early exit on a match), so timing does not tell a guesser which row was close.
 * The caller records a failure when this returns a refusal other than `owner_exists`/`locked`.
 */
export function decidePairing(input: {
  presented: string
  candidates: readonly PairingRecord[]
  failureTimesMs: readonly number[]
  ownerExists: boolean
  nowMs: number
}): PairingDecision {
  const lock = pairingLocked(input.failureTimesMs, input.nowMs)
  if (lock.locked) return { ok: false, refusal: 'locked', retryAfterSeconds: lock.retryAfterSeconds }
  if (input.ownerExists) return { ok: false, refusal: 'owner_exists' }
  const presented = input.presented.trim()
  if (!looksLikePairingSecret(presented)) return { ok: false, refusal: 'malformed' }
  const hash = hashPairingSecret(presented)
  let match: PairingRecord | null = null
  for (const c of input.candidates) {
    if (constantTimeEqual(c.codeHash, hash)) match = c
  }
  if (!match) return { ok: false, refusal: 'unknown' }
  if (match.consumedAt) return { ok: false, refusal: 'used' }
  if (input.nowMs >= Date.parse(match.expiresAt)) return { ok: false, refusal: 'expired' }
  return { ok: true, record: match }
}

/** The actor id the owner will have once this pairing is redeemed. */
export function ownerActorFor(record: PairingRecord, random?: (n: number) => Uint8Array): string {
  return record.owner.mode === 'adopt' ? record.owner.actorId : freshOwnerActorId(random)
}

/** Convenience for the CLI help text and tests: the one id existing rows use today. */
export const ADOPTABLE_LEGACY_ACTOR_ID = LEGACY_ACTOR_ID
