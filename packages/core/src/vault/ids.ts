/**
 * Device and item identifiers (spec 27.17, ENC-163).
 *
 * An item id is 128 bits of randomness in base64url, with no timestamp and no sequence (rule 1), and
 * it encodes nothing about the workspace, the kind or the parent (rule 2). Ids are stable across sync
 * and restore, which is why they can appear in links and audit events (rule 3). A device id is random
 * per device and shown to the person as a short fingerprint, never as the raw id (rule 4). A restore
 * that brings ids back keeps them, and a collision is a hard error rather than a merge (rule 5).
 */

export const ITEM_ID_BYTES = 16

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

function base64url(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.byteLength; i += 3) {
    const b0 = bytes[i]
    const b1 = i + 1 < bytes.byteLength ? bytes[i + 1] : undefined
    const b2 = i + 2 < bytes.byteLength ? bytes[i + 2] : undefined
    out += ALPHABET[b0 >> 2]
    out += ALPHABET[((b0 & 0x03) << 4) | ((b1 ?? 0) >> 4)]
    if (b1 === undefined) break
    out += ALPHABET[((b1 & 0x0f) << 2) | ((b2 ?? 0) >> 6)]
    if (b2 === undefined) break
    out += ALPHABET[b2 & 0x3f]
  }
  return out
}

/** A random 128-bit id, base64url, 22 characters. */
export function newItemId(random: (n: number) => Uint8Array = cryptoRandom): string {
  return base64url(random(ITEM_ID_BYTES))
}

export function cryptoRandom(n: number): Uint8Array {
  const bytes = new Uint8Array(n)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}

/** Rule 4: a short fingerprint the person can read out, in two groups of four. */
export function deviceFingerprint(deviceId: string): string {
  const clean = deviceId.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const body = clean.slice(0, 8).padEnd(8, '0')
  return `${body.slice(0, 4)}-${body.slice(4, 8)}`
}

/** Rule 5: a collision is a hard error, never a merge. */
export function assertNoCollisions(ids: readonly string[]): void {
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) throw new Error('id collision')
    seen.add(id)
  }
}
