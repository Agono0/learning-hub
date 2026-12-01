/**
 * The pair key (spec 26, DISC-031 rules 4 and 5).
 *
 * Pairing produces one shared secret per device pair. It is derived from what
 * both devices saw during the exchange (the code they compared and the two
 * commitments), it feeds the passphrase input of the existing E2EE envelope, and
 * it is never shown, logged or exported.
 *
 * Three properties matter:
 *
 * 1. Both devices derive the same passphrase from the same exchange, without
 *    either of them sending it (rule 3: pairing works fully offline).
 * 2. The typed code alone is not the secret. The commitments go into the
 *    derivation, so knowing a code after confirmation grants nothing (DISC-032
 *    rule 5), and a re-pair with fresh commitments produces a different key
 *    (DISC-031 rule 2).
 * 3. What leaves this module is a handle: an opaque reference into platform key
 *    storage. The passphrase itself goes to the keystore and to the envelope,
 *    never to a log line, a row or an export (rule 4).
 */
import { DEFAULT_PBKDF2_ITERATIONS } from '../sync-crypto'

/** Bytes of derived key material before it becomes the envelope passphrase. */
export const PAIR_KEY_BYTES = 32

/** The opaque record a device keeps: a reference, never key material. */
export interface PairKeyHandle {
  /** Reference into platform key storage (`trusted_peers.key_ref`). */
  ref: string
  /** When the pair was confirmed. Re-pairing writes a new one. */
  pairedAt: number
}

/**
 * A handle for a stored pair key. Nothing here can recover the passphrase; the
 * keystore holds it under `ref`.
 */
export function pairKeyHandle(ref: string, pairedAt: number): PairKeyHandle {
  const trimmed = ref.trim()
  if (trimmed.length === 0) throw new Error('a pair key reference is required')
  return { ref: trimmed, pairedAt }
}

/** A safe representation for logs and diagnostics: the reference, never the key. */
export function describePairKey(handle: PairKeyHandle): string {
  return `[pair-key ${handle.ref}]`
}

/**
 * Derives the shared passphrase both devices compute after a confirmed
 * exchange. The code is part of the input but is not enough on its own: the two
 * commitments bind the key to the keys that were actually exchanged.
 */
export async function derivePairPassphrase(opts: {
  /** The code the two people compared, normalized (DISC-032). */
  code: string
  /** Our commitment and the peer's; order does not matter. */
  commitments: readonly [string, string]
  /** The pair id, which keeps two pairs on one device apart. */
  pairId: string
  iterations?: number
}): Promise<string> {
  const code = opts.code.trim().toUpperCase()
  if (code.length === 0) throw new Error('a pairing code is required')
  const pairId = opts.pairId.trim()
  if (pairId.length === 0) throw new Error('a pair id is required')
  const [first, second] = opts.commitments
  if (!first || !second) throw new Error('both commitments are required')
  // Sorted, so both sides derive the same value regardless of who speaks first.
  const [a, b] = [first.trim(), second.trim()].sort()
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('Web Crypto subtle API is unavailable in this runtime')
  const material = await subtle.importKey(
    'raw',
    new TextEncoder().encode(code),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  )
  const bits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(`${pairId}\u0000${a}\u0000${b}`),
      iterations: opts.iterations ?? DEFAULT_PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    material,
    PAIR_KEY_BYTES * 8,
  )
  return bytesToBase64(new Uint8Array(bits))
}

/** Compares two derived passphrases without leaking their length in the loop. */
export function pairPassphrasesMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof btoa === 'function') {
    let binary = ''
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!)
    return btoa(binary)
  }
  const G = globalThis as unknown as {
    Buffer?: { from(b: Uint8Array): { toString(enc: 'base64'): string } }
  }
  if (G.Buffer) return G.Buffer.from(bytes).toString('base64')
  throw new Error('Base64 encoder unavailable in this runtime')
}
