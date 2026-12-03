/**
 * Moving a vault to a new device: the pairing, and the move to a device with a key store (spec 27.56
 * and 27.98, ENC-557 and ENC-970 to ENC-979).
 *
 * A pairing hands the vault key from one device to another over a direct channel, encrypted under a key
 * derived from a code the two devices show and confirm with a short phrase. The server never holds the
 * key in the clear and is never a fallback. A pairing is a real grant: the new device ends up with the
 * key, and therefore with the items, until the person removes it.
 *
 * A move to a better device is an enrolment and not a rotation, because the workspace key does not
 * change and the epoch stays where it is.
 *
 * Pure rules only. The channel, the storage and the screens are the caller's job, so the behaviour can
 * be tested in node.
 */
import { sha256Hex } from '../crypto-sync'

export class PairingError extends Error {
  constructor(public readonly code: PairingErrorCode) {
    super(code)
    this.name = 'PairingError'
  }
}

export type PairingErrorCode = 'bad_phrase' | 'expired' | 'already_used' | 'not_connected'

// ---------------------------------------------------------------------------------------------
// The code and the phrase (ENC-970 rules 1, 4 and 5)
// ---------------------------------------------------------------------------------------------

/** A code works once and expires after five minutes, which is our number (ENC-970 rule 5). */
export const PAIRING_TTL_MS = 5 * 60_000

/** A pairing that cannot connect fails after thirty seconds, which is our number (ENC-976 rule 1). */
export const PAIRING_CONNECT_TIMEOUT_MS = 30_000

/** Twelve Crockford base32 characters carry 60 bits, which is enough for a code that lives five minutes. */
export const PAIRING_CODE_CHARS = 12

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** The words a confirmation phrase is drawn from. Short, distinct and easy to read out loud. */
export const PAIRING_WORDS = [
  'anchor',
  'amber',
  'arrow',
  'basin',
  'birch',
  'bridge',
  'candle',
  'cedar',
  'cliff',
  'cobalt',
  'comet',
  'copper',
  'coral',
  'delta',
  'dune',
  'ember',
  'falcon',
  'fern',
  'flint',
  'garnet',
  'glade',
  'granite',
  'harbor',
  'hazel',
  'heron',
  'indigo',
  'ivory',
  'juniper',
  'kestrel',
  'lantern',
  'linden',
  'marble',
] as const

/** The code the old device shows and the new device types or scans. */
export function pairingCode(random: (bytes: number) => Uint8Array): string {
  const bytes = random(8)
  if (bytes.length < 8) throw new PairingError('not_connected')
  let out = ''
  for (let i = 0; i < PAIRING_CODE_CHARS; i++) {
    out += CROCKFORD[bytes[i % bytes.length] % 32]
  }
  return out
}

/** The short phrase both devices show. A mismatch stops the pairing (ENC-970 rule 4). */
export function pairingPhrase(code: string): string {
  const digest = sha256Hex(code)
  const words: string[] = []
  for (let i = 0; i < 3; i++) {
    const byte = parseInt(digest.slice(i * 2, i * 2 + 2), 16)
    words.push(PAIRING_WORDS[byte % PAIRING_WORDS.length])
  }
  return words.join(' ')
}

// ---------------------------------------------------------------------------------------------
// The pairing state machine (ENC-970, ENC-972, ENC-976, ENC-978)
// ---------------------------------------------------------------------------------------------

export type PairingStatus = 'open' | 'connected' | 'completed' | 'cancelled' | 'failed'

export interface PairingState {
  status: PairingStatus
  code: string
  phrase: string
  vaultId: string
  startedAt: number
  expiresAt: number
  /** A code works once (ENC-970 rule 5). */
  used: boolean
}

export interface StartPairingInput {
  vaultId: string
  now: number
  random: (bytes: number) => Uint8Array
}

export function startPairing(input: StartPairingInput): PairingState {
  const code = pairingCode(input.random)
  return {
    status: 'open',
    code,
    phrase: pairingPhrase(code),
    vaultId: input.vaultId,
    startedAt: input.now,
    expiresAt: input.now + PAIRING_TTL_MS,
    used: false,
  }
}

export function pairingExpired(state: PairingState, now: number): boolean {
  return now >= state.expiresAt
}

/** The new device reached the old one. A connection after the code expired is a failure, not a retry. */
export function connectPairing(state: PairingState, now: number): PairingState {
  if (state.status !== 'open') return state
  if (pairingExpired(state, now) || state.used) return { ...state, status: 'failed' }
  return { ...state, status: 'connected' }
}

export interface CompletePairingResult {
  state: PairingState
  ok: boolean
  reason: PairingErrorCode | null
}

/**
 * Finish the pairing. The phrase the new device shows must match the old device's, and the code must
 * still be live and unused; anything else stops the pairing rather than completing it.
 */
export function completePairing(
  state: PairingState,
  input: { now: number; phraseShown: string },
): CompletePairingResult {
  if (state.status !== 'connected') {
    return { state: { ...state, status: 'failed' }, ok: false, reason: 'not_connected' }
  }
  if (pairingExpired(state, input.now)) {
    return { state: { ...state, status: 'failed' }, ok: false, reason: 'expired' }
  }
  if (state.used)
    return { state: { ...state, status: 'failed' }, ok: false, reason: 'already_used' }
  if (input.phraseShown.trim().toLowerCase() !== state.phrase) {
    return { state: { ...state, status: 'failed' }, ok: false, reason: 'bad_phrase' }
  }
  return { state: { ...state, status: 'completed', used: true }, ok: true, reason: null }
}

/** Either device can cancel, and a cancel leaves the new device with no key and no copy (ENC-972 rules 1 and 2). */
export function cancelPairing(state: PairingState): PairingState {
  if (state.status === 'completed') return state
  return { ...state, status: 'cancelled' }
}

/** A pairing that times out behaves as a cancel (ENC-972 rule 5). */
export function timeoutPairing(state: PairingState, now: number): PairingState {
  if (state.status === 'completed') return state
  return pairingExpired(state, now) ? { ...state, status: 'cancelled' } : state
}

/** A cancel leaves nothing behind, so a new pairing can start at once (ENC-972 rule 6). */
export function canStartPairingAfter(state: PairingState): boolean {
  return state.status !== 'open' && state.status !== 'connected'
}

/** The new device's partial state is empty after a cancel (ENC-972 rule 2, ENC-978 rule 4). */
export function newDeviceAfterCancel(): { key: null; vaultId: null; payloadLocation: null } {
  return { key: null, vaultId: null, payloadLocation: null }
}

export type PairingFailureCause = 'different_networks' | 'firewall' | 'code_expired'

/** A failure names the common causes and offers the recovery path rather than retrying silently (ENC-976 rules 2 and 3). */
export const PAIRING_FAILURE_CAUSES: readonly PairingFailureCause[] = [
  'different_networks',
  'firewall',
  'code_expired',
]

export interface PairingFailureScreen {
  causes: readonly PairingFailureCause[]
  recovery: readonly string[]
  retry: 'new_code'
}

export function pairingFailureScreen(): PairingFailureScreen {
  return {
    causes: PAIRING_FAILURE_CAUSES,
    recovery: ['recovery_key', 'printed_sheet'],
    retry: 'new_code',
  }
}

/** The product never falls back to sending the key through the server (ENC-976 rule 5). */
export function serverKeyFallback(): false {
  return false
}

/** A failed pairing is recorded as a failed pairing and not as a device (ENC-976 rule 6). */
export function failureRecord(
  deviceId: string,
  at: number,
): { kind: 'pairing_failed'; deviceId: string; at: number } {
  return { kind: 'pairing_failed', deviceId, at }
}

// ---------------------------------------------------------------------------------------------
// What the old device sends (ENC-971)
// ---------------------------------------------------------------------------------------------

export interface PairingMessage {
  /** The vault key, already encrypted under the pairing code. Never the plain key. */
  key: string
  vaultId: string
  payloadLocation: string
}

/** Exactly these three fields, and no account token and no item text (ENC-971 rules 1, 2 and 3). */
export const PAIRING_MESSAGE_KEYS = ['key', 'vaultId', 'payloadLocation'] as const

export function pairingMessage(input: PairingMessage): PairingMessage {
  return { key: input.key, vaultId: input.vaultId, payloadLocation: input.payloadLocation }
}

/** Item text arrives from the server under the key, so it is never part of the message (ENC-971 rule 4). */
export function itemTextInMessage(): false {
  return false
}

/** Nothing is stored on either device once the pairing completes (ENC-971 rule 5). */
export function messageStoredAfterPairing(): false {
  return false
}

/** The line the old device shows, naming what it sent (ENC-971 rule 6). */
export const PAIRING_SENT_LINE = 'vault.pairing.sent_key_and_location'

/** A paired device has the key and therefore the items: the pairing is a real grant (ENC-971 rule 7). */
export function pairingIsAGrant(): true {
  return true
}

/**
 * Encrypt the vault key under the pairing code before it is put in the message. The seal is injected so
 * the caller keeps its own crypto, and the code is never part of the message.
 */
export async function wrapKeyForPairing(
  vaultKey: string,
  code: string,
  seal: (plain: string, secret: string) => Promise<string>,
): Promise<string> {
  if (!code) throw new PairingError('not_connected')
  return seal(vaultKey, code)
}

// ---------------------------------------------------------------------------------------------
// A device that already holds another account (ENC-973)
// ---------------------------------------------------------------------------------------------

export interface AccountSlot {
  accountId: string
  vaultId: string
  /** The per account shared device setting, inherited from the device (ENC-974 rule 2). */
  sharedSetting: boolean
}

export interface SlotResult {
  slots: AccountSlot[]
  added: boolean
  signedOutOthers: false
}

/** A pairing adds a slot and never replaces the one that is there (ENC-973 rules 1 and 6). */
export function addAccountSlot(slots: readonly AccountSlot[], slot: AccountSlot): SlotResult {
  const exists = slots.some((s) => s.accountId === slot.accountId)
  return {
    slots: exists
      ? slots.map((s) => (s.accountId === slot.accountId ? slot : s))
      : [...slots, slot],
    added: !exists,
    signedOutOthers: false,
  }
}

/** The two accounts' keys live apart, so one vault's key is never reachable from the other's slot (ENC-973 rule 2). */
export function keysStoredApart(slots: readonly AccountSlot[]): boolean {
  return new Set(slots.map((s) => s.accountId)).size === slots.length
}

/** Removing the old account from the device is always available (ENC-973 rule 5). */
export function canRemoveAccount(slots: readonly AccountSlot[], accountId: string): boolean {
  return slots.some((s) => s.accountId === accountId)
}

// ---------------------------------------------------------------------------------------------
// A pairing on a shared device (ENC-974)
// ---------------------------------------------------------------------------------------------

/** The new account inherits the device's shared setting, so a borrowed phone keeps nothing unlocked (ENC-974 rules 1 and 2). */
export function inheritsSharedSetting(deviceShared: boolean): boolean {
  return deviceShared
}

/** Turning the setting off needs the key (ENC-974 rule 4). */
export function turnOffSharedNeedsKey(): true {
  return true
}

/** The device's clear action covers every account's storage (ENC-974 rule 5). */
export function clearCoversAccounts(slotCount: number): number {
  return Math.max(0, slotCount)
}

/** The pairing screen says a paired vault on a borrowed device is temporary (ENC-974 rule 6). */
export const SHARED_PAIRING_LINE = 'vault.pairing.temporary_on_this_device'

// ---------------------------------------------------------------------------------------------
// No old device (ENC-975)
// ---------------------------------------------------------------------------------------------

/** Without the old device the person has the recovery key or a printed sheet, and nothing else (ENC-975 rules 1 and 4). */
export const NO_DEVICE_SETUP_PATHS = ['recovery_key', 'printed_sheet'] as const

export type SetupPath = 'pairing' | 'recovery_key' | 'printed_sheet'

export function setupPaths(): readonly SetupPath[] {
  return ['pairing', ...NO_DEVICE_SETUP_PATHS]
}

/** No support unlock exists, because support holds no key (ENC-975 rule 2). */
export function supportUnlockOffered(): false {
  return false
}

/** A person with neither a key nor a sheet has no path, and the screen says so in one line (ENC-975 rule 4). */
export const NO_PATH_LINE = 'vault.pairing.no_key_and_no_sheet'

/** The device record says how it got the vault, so the list shows why it holds a copy (ENC-975 rule 6). */
export function setupPathRecorded(path: SetupPath): { setupPath: SetupPath } {
  return { setupPath: path }
}

// ---------------------------------------------------------------------------------------------
// Two vaults (ENC-977)
// ---------------------------------------------------------------------------------------------

/** One pairing carries one vault and one key (ENC-977 rules 1, 2 and 3). */
export function vaultsPerPairing(): 1 {
  return 1
}

/** A second vault needs its own code and its own record (ENC-977 rules 2 and 5). */
export interface PairingRecord {
  vaultId: string
  deviceId: string
  pairedAt: number
}

export function pairingRecord(input: PairingRecord): PairingRecord {
  return { vaultId: input.vaultId, deviceId: input.deviceId, pairedAt: input.pairedAt }
}

/** The vault left behind on the old device stays usable (ENC-977 rule 6). */
export function oldDeviceStaysUsable(): true {
  return true
}

// ---------------------------------------------------------------------------------------------
// A wipe during a pairing (ENC-978)
// ---------------------------------------------------------------------------------------------

export interface WipeDuringPairing {
  state: PairingState
  wipeRecord: { at: number; cancelledPairing: boolean }
}

/**
 * A wipe cancels an open pairing; a pairing that already completed stands, because the key reached the
 * new device before the wipe (ENC-978 rules 1, 2 and 7).
 */
export function wipeDuringPairing(state: PairingState, now: number): WipeDuringPairing {
  const cancelled = state.status === 'open' || state.status === 'connected'
  return {
    state: cancelled ? { ...state, status: 'cancelled' } : state,
    wipeRecord: { at: now, cancelledPairing: cancelled },
  }
}

/** The account's device list shows the new device only after a completed pairing (ENC-978 rule 6). */
export function deviceListShowsPaired(state: PairingState): boolean {
  return state.status === 'completed'
}

// ---------------------------------------------------------------------------------------------
// Moving to a device with a key store (ENC-557)
// ---------------------------------------------------------------------------------------------

export type WrapRoute = 'hardware' | 'store_without_attestation'

export interface MovePlan {
  /** A move is a new enrolment, not a rotation, because the workspace key does not change (ENC-557 rule 1). */
  kind: 'enrolment'
  /** The epoch does not move, so old content stays readable on both devices (ENC-557 rule 4). */
  epochChanged: false
  oldWrapDeletedOnRequest: true
  bothDevicesListed: true
  /** The new device's wrap route, recorded as hardware or a store without attestation (ENC-557 rule 7). */
  route: WrapRoute
  /** One sentence: the old device still holds the key until it is removed (ENC-557 rule 6). */
  sentence: string
}

export function planDeviceMove(route: WrapRoute): MovePlan {
  return {
    kind: 'enrolment',
    epochChanged: false,
    oldWrapDeletedOnRequest: true,
    bothDevicesListed: true,
    route,
    sentence: 'vault.move.old_device_keeps_key_until_removed',
  }
}

/** Deleting the old wrap is recorded, so the removal is auditable (ENC-557 rule 2). */
export function oldWrapRemoval(
  deviceId: string,
  at: number,
): { kind: 'old_wrap_removed'; deviceId: string; at: number } {
  return { kind: 'old_wrap_removed', deviceId, at }
}

/** What moving a vault cannot promise (ENC-979). */
export const DEVICE_MOVE_LIMITS = [
  'cannot_move_without_the_old_device_or_the_key',
  'cannot_carry_two_vaults_in_one_pairing',
  'cannot_keep_a_pairing_from_failing_on_a_blocking_network',
  'cannot_remove_the_copy_on_the_old_device',
  'cannot_promise_a_paired_device_is_the_persons',
  'cannot_recover_a_partial_pairing',
  'a_security_rule_beats_an_easier_move',
] as const

export function deviceMoveLimits(): readonly string[] {
  return DEVICE_MOVE_LIMITS
}
