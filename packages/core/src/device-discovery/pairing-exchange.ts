/**
 * Mediated pairing exchange: the rules a server (or any store both devices can reach) applies when device A
 * shows a short code and device B types it.
 *
 * Pure and storage-free. The mediator keeps an `ExchangeRecord` per open pairing and a `RateState` per actor
 * and passes them through these functions; it stores what comes back.
 *
 * Threat model, so a reader can judge it:
 * - The code is about 34 bits and lives minutes. It is NOT a secret strong enough to grant anything on its
 *   own. A claim only moves the record to "claimed"; trust is created when both users confirm the key
 *   fingerprint of the other device. Nothing here yields owner or session authority.
 * - The store holds a lookup key (SHA-256 of a versioned, normalized code), never the code. A leaked store
 *   gives an attacker a 34 bit offline search over records that are already expired or claimed within
 *   minutes, which is why records are purged on expiry and why the fingerprint step exists.
 * - Online guessing is limited per actor: failed claims are counted in a sliding window and the actor is
 *   blocked for the rest of the window. The limiter key is chosen by the mediator (an authenticated device
 *   identity, never a client-supplied name).
 * - A record can be claimed by one device, once.
 */
import { isWellFormedPairingCode, normalizePairingCode } from './pairing-code'
import { DEFAULT_PAIRING_TTL_MS, deviceDescriptorSchema, type DeviceDescriptor } from './types'

export const EXCHANGE_KEY_VERSION = 'lh-pair-v1'
export const DEFAULT_CLAIM_FAILURE_LIMIT = 8
export const DEFAULT_CLAIM_WINDOW_MS = 10 * 60_000
export const DEFAULT_CREATE_LIMIT = 6

export type ExchangeState = 'open' | 'claimed' | 'completed' | 'cancelled'

export interface ExchangeRecord {
  sessionId: string
  /** Lookup key derived from the code. The code itself is never stored. */
  lookupKey: string
  state: ExchangeState
  createdAtMs: number
  expiresAtMs: number
  initiator: DeviceDescriptor
  claimer: DeviceDescriptor | null
  /** Key fingerprint of each device, set when the OTHER side confirms it. Both present means both users confirmed. */
  initiatorFingerprint: string | null
  claimerFingerprint: string | null
}

export interface RateState {
  /** Timestamps (epoch ms) of recent events inside the window, oldest first. */
  events: number[]
}

export const emptyRateState = (): RateState => ({ events: [] })

function toHex(bytes: Uint8Array): string {
  let out = ''
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0')
  return out
}

/** Lookup key for a code, or null when the input cannot be a code (wrong shape or checksum). */
export async function pairingLookupKey(input: string): Promise<string | null> {
  if (!isWellFormedPairingCode(input)) return null
  const code = normalizePairingCode(input)
  if (code === null) return null
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('WebCrypto unavailable in this runtime')
  const digest = await subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${EXCHANGE_KEY_VERSION}:${code}`),
  )
  return toHex(new Uint8Array(digest))
}

export interface RateDecision {
  allowed: boolean
  state: RateState
  /** When blocked: ms until the oldest counted event leaves the window. */
  retryAfterMs: number
}

function pruned(state: RateState, nowMs: number, windowMs: number): number[] {
  return state.events.filter((at) => nowMs - at < windowMs)
}

/** Is this actor currently allowed to try? Does not record anything. */
export function checkRate(
  state: RateState,
  input: { nowMs: number; limit: number; windowMs: number },
): RateDecision {
  const events = pruned(state, input.nowMs, input.windowMs)
  if (events.length < input.limit) {
    return { allowed: true, state: { events }, retryAfterMs: 0 }
  }
  const oldest = events[0] ?? input.nowMs
  return {
    allowed: false,
    state: { events },
    retryAfterMs: Math.max(0, oldest + input.windowMs - input.nowMs),
  }
}

export function recordRateEvent(
  state: RateState,
  input: { nowMs: number; windowMs: number },
): RateState {
  return { events: [...pruned(state, input.nowMs, input.windowMs), input.nowMs] }
}

export type ExchangeRefusal =
  | 'rate_limited'
  | 'invalid_code'
  | 'not_found'
  | 'expired'
  | 'already_claimed'
  | 'self_pairing'
  | 'not_claimed'
  | 'not_a_party'
  | 'fingerprint_changed'
  | 'cancelled'

export interface CreateExchangeInput {
  sessionId: string
  code: string
  initiator: unknown
  nowMs: number
  ttlMs?: number
  /** The creating actor's recent create events, to stop a device flooding the store with open records. */
  createRate?: RateState
  createLimit?: number
}

export type CreateExchangeResult =
  | { ok: true; record: ExchangeRecord; createRate: RateState }
  | { ok: false; reason: 'invalid_code' | 'invalid_device' | 'rate_limited'; retryAfterMs?: number }

export async function createExchange(input: CreateExchangeInput): Promise<CreateExchangeResult> {
  const windowMs = DEFAULT_CLAIM_WINDOW_MS
  const limit = input.createLimit ?? DEFAULT_CREATE_LIMIT
  const decision = checkRate(input.createRate ?? emptyRateState(), {
    nowMs: input.nowMs,
    limit,
    windowMs,
  })
  if (!decision.allowed) {
    return { ok: false, reason: 'rate_limited', retryAfterMs: decision.retryAfterMs }
  }
  const initiator = deviceDescriptorSchema.safeParse(input.initiator)
  if (!initiator.success) return { ok: false, reason: 'invalid_device' }
  const lookupKey = await pairingLookupKey(input.code)
  if (lookupKey === null) return { ok: false, reason: 'invalid_code' }
  if (input.sessionId.trim().length < 8) return { ok: false, reason: 'invalid_code' }
  return {
    ok: true,
    createRate: recordRateEvent(decision.state, { nowMs: input.nowMs, windowMs }),
    record: {
      sessionId: input.sessionId.trim(),
      lookupKey,
      state: 'open',
      createdAtMs: input.nowMs,
      expiresAtMs: input.nowMs + (input.ttlMs ?? DEFAULT_PAIRING_TTL_MS),
      initiator: initiator.data,
      claimer: null,
      initiatorFingerprint: null,
      claimerFingerprint: null,
    },
  }
}

export function isExchangeLive(record: ExchangeRecord, nowMs: number): boolean {
  return (record.state === 'open' || record.state === 'claimed') && nowMs < record.expiresAtMs
}

export interface ClaimInput {
  /** What the user typed on device B. */
  code: string
  peer: unknown
  nowMs: number
  /** The records the mediator holds, to look the code up in. */
  records: readonly ExchangeRecord[]
  claimRate?: RateState
  failureLimit?: number
  windowMs?: number
}

export type ClaimResult =
  | { ok: true; record: ExchangeRecord; claimRate: RateState }
  | { ok: false; reason: ExchangeRefusal; claimRate: RateState; retryAfterMs?: number }

/**
 * Device B submits a code. Every failure counts against the actor, including a malformed code, so typing
 * random strings cannot be used to probe without cost. A success clears nothing: the window slides on its own.
 *
 * The budget refuses failures, not claims (#5865). Its key is the caller's address, which the claimant
 * does not control: behind a proxy every client shares one, so refusing before the code was read let one
 * client's failures lock every other client out of pairing. The code is the proof, so a claim that names
 * a live record is admitted whatever the budget says, and every attempt that names nothing counts.
 */
export async function claimExchange(input: ClaimInput): Promise<ClaimResult> {
  const windowMs = input.windowMs ?? DEFAULT_CLAIM_WINDOW_MS
  const limit = input.failureLimit ?? DEFAULT_CLAIM_FAILURE_LIMIT
  const before = input.claimRate ?? emptyRateState()
  const decision = checkRate(before, { nowMs: input.nowMs, limit, windowMs })
  const fail = (reason: ExchangeRefusal): ClaimResult => ({
    ok: false,
    reason,
    claimRate: recordRateEvent(decision.state, { nowMs: input.nowMs, windowMs }),
  })
  // A spent budget answers a failed attempt with `rate_limited` rather than with which part of the code
  // was wrong, and it does not count the attempt again.
  const spent = (): ClaimResult => ({
    ok: false,
    reason: 'rate_limited',
    claimRate: decision.state,
    retryAfterMs: decision.retryAfterMs,
  })
  const refuse = (reason: ExchangeRefusal): ClaimResult =>
    decision.allowed ? fail(reason) : spent()
  const peer = deviceDescriptorSchema.safeParse(input.peer)
  if (!peer.success) return refuse('invalid_code')
  const key = await pairingLookupKey(input.code)
  if (key === null) return refuse('invalid_code')
  const found = input.records.find((record) => record.lookupKey === key)
  if (!found) return refuse('not_found')
  if (found.state === 'cancelled') return refuse('cancelled')
  if (!isExchangeLive(found, input.nowMs)) return refuse('expired')
  if (found.state !== 'open') return refuse('already_claimed')
  if (found.initiator.deviceId === peer.data.deviceId) return refuse('self_pairing')
  // The code names a live record: admit the claim even when the address's budget is spent.
  return {
    ok: true,
    claimRate: decision.state,
    record: { ...found, state: 'claimed', claimer: peer.data },
  }
}

/**
 * One party confirms the fingerprint of the OTHER device after comparing it on screen. When both have
 * confirmed, the record is completed. Repeating the same confirmation is a no-op; a different fingerprint
 * from the same side is refused rather than overwritten.
 */
export function confirmExchange(
  record: ExchangeRecord,
  input: { deviceId: string; fingerprint: string; nowMs: number },
): { ok: true; record: ExchangeRecord } | { ok: false; reason: ExchangeRefusal } {
  const fingerprint = input.fingerprint.trim()
  if (fingerprint.length < 8) return { ok: false, reason: 'invalid_code' }
  if (record.state === 'cancelled') return { ok: false, reason: 'cancelled' }
  if (record.state === 'open') return { ok: false, reason: 'not_claimed' }
  if (record.state === 'claimed' && input.nowMs >= record.expiresAtMs) {
    return { ok: false, reason: 'expired' }
  }
  const isInitiator = input.deviceId === record.initiator.deviceId
  const isClaimer = record.claimer !== null && input.deviceId === record.claimer.deviceId
  if (!isInitiator && !isClaimer) return { ok: false, reason: 'not_a_party' }
  // Each field is the fingerprint of that device, as confirmed by the OTHER side.
  const field = isInitiator ? 'claimerFingerprint' : 'initiatorFingerprint'
  const existing = record[field]
  if (existing !== null && existing !== fingerprint) {
    return { ok: false, reason: 'fingerprint_changed' }
  }
  const next: ExchangeRecord = { ...record, [field]: fingerprint }
  const done = next.initiatorFingerprint !== null && next.claimerFingerprint !== null
  return { ok: true, record: done ? { ...next, state: 'completed' } : next }
}

export function cancelExchange(record: ExchangeRecord, deviceId: string): ExchangeRecord {
  if (record.state === 'completed' || record.state === 'cancelled') return record
  if (deviceId !== record.initiator.deviceId) return record
  return { ...record, state: 'cancelled' }
}

/** Records the mediator can delete: expired, cancelled, or completed. */
export function purgeableExchanges(
  records: readonly ExchangeRecord[],
  nowMs: number,
): ExchangeRecord[] {
  return records.filter(
    (record) =>
      record.state === 'cancelled' || record.state === 'completed' || nowMs >= record.expiresAtMs,
  )
}

/**
 * What a device receives when the exchange completes: the other device's descriptor and the fingerprint the
 * other side confirmed for it. This is a device record for the pairing store, not a credential.
 */
export function peerViewOf(
  record: ExchangeRecord,
  deviceId: string,
): { peer: DeviceDescriptor; peerConfirmedFingerprint: string } | null {
  if (record.state !== 'completed' || record.claimer === null) return null
  if (deviceId === record.initiator.deviceId && record.claimerFingerprint !== null) {
    return { peer: record.claimer, peerConfirmedFingerprint: record.claimerFingerprint }
  }
  if (deviceId === record.claimer.deviceId && record.initiatorFingerprint !== null) {
    return { peer: record.initiator, peerConfirmedFingerprint: record.initiatorFingerprint }
  }
  return null
}
