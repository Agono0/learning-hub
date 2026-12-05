/**
 * The recovery key (ENC-060): 20 bytes from the CSPRNG, written as 5 groups of 8 characters in
 * Crockford base32. Crockford leaves out I, L, O and U, so a key read off paper or a printed card is
 * hard to mistype. 20 bytes is 160 bits, which is exactly 32 base32 characters; the 40 characters
 * shown are 5 bits each, so the 8 groups of 5 chars carry the 160 bits plus a 40 bit check suffix
 * made from SHA-256 of the key, which catches a typo before any key derivation runs.
 *
 * Layout: 32 data characters + 8 check characters = 40 characters = 5 groups of 8.
 */
import { sha256 } from '../crypto-sync'

export const RECOVERY_KEY_BYTES = 20
export const RECOVERY_GROUPS = 5
export const RECOVERY_GROUP_SIZE = 8
const CHECK_CHARS = 8

/** Crockford base32 alphabet, no I L O U. */
export const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export class RecoveryKeyError extends Error {
  constructor(public code: 'bad_length' | 'bad_character' | 'bad_check') {
    super(code)
    this.name = 'RecoveryKeyError'
  }
}

/** Encode bytes as Crockford base32 (no padding). */
export function encodeCrockford(bytes: Uint8Array): string {
  let bits = 0
  let acc = 0
  let out = ''
  for (const b of bytes) {
    acc = (acc << 8) | b
    bits += 8
    while (bits >= 5) {
      out += CROCKFORD[(acc >>> (bits - 5)) & 31]
      bits -= 5
    }
    acc &= (1 << bits) - 1
  }
  if (bits > 0) out += CROCKFORD[(acc << (5 - bits)) & 31]
  return out
}

/** Decode Crockford base32 to bytes. Throws `bad_character` on a letter outside the alphabet. */
export function decodeCrockford(text: string): Uint8Array {
  let bits = 0
  let acc = 0
  const out: number[] = []
  for (const ch of text) {
    const v = CROCKFORD.indexOf(ch)
    if (v < 0) throw new RecoveryKeyError('bad_character')
    acc = (acc << 5) | v
    bits += 5
    if (bits >= 8) {
      out.push((acc >>> (bits - 8)) & 255)
      bits -= 8
    }
    acc &= (1 << bits) - 1
  }
  return Uint8Array.from(out)
}

/**
 * Normalise what a person typed: upper case, drop spaces, dashes and underscores, and fold the
 * look-alikes Crockford defines (O to 0, I and L to 1). U is not folded: it is not in the alphabet.
 */
export function normalizeRecoveryInput(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s\-_]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
}

function checkSuffix(raw: Uint8Array): string {
  return encodeCrockford(sha256(raw)).slice(0, CHECK_CHARS)
}

/** Format 40 characters as `XXXXXXXX-XXXXXXXX-...` (5 groups of 8). */
export function groupRecoveryKey(flat: string): string {
  const groups: string[] = []
  for (let i = 0; i < flat.length; i += RECOVERY_GROUP_SIZE) {
    groups.push(flat.slice(i, i + RECOVERY_GROUP_SIZE))
  }
  return groups.join('-')
}

export interface GeneratedRecoveryKey {
  /** The 20 secret bytes. Callers zero this after wrapping. */
  raw: Uint8Array
  /** The grouped string shown once to the person. */
  display: string
}

/** Make a fresh recovery key from the CSPRNG. */
export function generateRecoveryKey(): GeneratedRecoveryKey {
  const raw = new Uint8Array(RECOVERY_KEY_BYTES)
  globalThis.crypto.getRandomValues(raw)
  return { raw, display: formatRecoveryKey(raw) }
}

/** Grouped display string for known raw bytes (data characters plus the check suffix). */
export function formatRecoveryKey(raw: Uint8Array): string {
  if (raw.length !== RECOVERY_KEY_BYTES) throw new RecoveryKeyError('bad_length')
  return groupRecoveryKey(encodeCrockford(raw) + checkSuffix(raw))
}

/**
 * Parse what a person typed back into the 20 raw bytes. A wrong length, a character outside the
 * alphabet or a failed check suffix is refused before any key derivation, so a typo costs nothing.
 */
export function parseRecoveryKey(input: string): Uint8Array {
  const flat = normalizeRecoveryInput(input)
  if (flat.length !== RECOVERY_GROUPS * RECOVERY_GROUP_SIZE)
    throw new RecoveryKeyError('bad_length')
  const data = flat.slice(0, 32)
  const check = flat.slice(32)
  const raw = decodeCrockford(data).slice(0, RECOVERY_KEY_BYTES)
  if (raw.length !== RECOVERY_KEY_BYTES) throw new RecoveryKeyError('bad_length')
  if (checkSuffix(raw) !== check) throw new RecoveryKeyError('bad_check')
  return raw
}
