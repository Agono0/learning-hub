/**
 * Size buckets for stored items (spec 27.17, ENC-161).
 *
 * The ciphertext length must not reveal the plaintext length precisely, so plaintext is padded to a
 * size bucket before it is encrypted (rule 1): 256 bytes, 512, 1 KiB and so on up to 1 MiB. The
 * padding is applied with a four-byte length prefix, so the decoder knows where the real content ends
 * (rule 2), and the filler is random rather than zeros, so two padded plaintexts of the same length
 * do not share a suffix pattern (rule 3). An item over 1 MiB is split into parts of at most 1 MiB and
 * each part is bucketed (rule 4). The bucket is never stored, since it follows from the length
 * (rule 5).
 */

export const BUCKET_BASE = 256
export const MAX_ITEM_BYTES = 1024 * 1024
export const LENGTH_PREFIX_BYTES = 4

/** Every bucket from 256 bytes up to 1 MiB, each double the one before. */
export function bucketSizes(): number[] {
  const sizes: number[] = []
  for (let size = BUCKET_BASE; size <= MAX_ITEM_BYTES; size *= 2) sizes.push(size)
  return sizes
}

/** The smallest bucket that holds `bytes` plus its length prefix, capped at 1 MiB. */
export function sizeBucket(bytes: number): number {
  const needed = Math.max(0, bytes) + LENGTH_PREFIX_BYTES
  for (const size of bucketSizes()) if (needed <= size) return size
  return MAX_ITEM_BYTES
}

/** Rule 4: parts of at most 1 MiB, each bucketed on its own. */
export function splitParts(bytes: number): number[] {
  const parts: number[] = []
  let left = Math.max(0, bytes)
  while (left > MAX_ITEM_BYTES) {
    parts.push(MAX_ITEM_BYTES)
    left -= MAX_ITEM_BYTES
  }
  parts.push(left)
  return parts
}

/**
 * Pad plaintext to its bucket: a four-byte big-endian length, the content, then random filler. The
 * caller supplies randomness so the padding is testable and, in the app, unpredictable.
 */
export function padPlaintext(plaintext: Uint8Array, random: (n: number) => Uint8Array): Uint8Array {
  const bucket = sizeBucket(plaintext.byteLength)
  const out = new Uint8Array(bucket)
  const view = new DataView(out.buffer)
  view.setUint32(0, plaintext.byteLength, false)
  out.set(plaintext, LENGTH_PREFIX_BYTES)
  const fillerStart = LENGTH_PREFIX_BYTES + plaintext.byteLength
  const fillerLength = bucket - fillerStart
  if (fillerLength > 0) out.set(random(fillerLength), fillerStart)
  return out
}

/** Read a padded plaintext back: the prefix says how much of the bucket is real. */
export function unpadPlaintext(padded: Uint8Array): Uint8Array {
  if (padded.byteLength < LENGTH_PREFIX_BYTES) throw new Error('padded body is too short')
  const view = new DataView(padded.buffer, padded.byteOffset, padded.byteLength)
  const length = view.getUint32(0, false)
  if (length > padded.byteLength - LENGTH_PREFIX_BYTES)
    throw new Error('length prefix is out of range')
  return padded.slice(LENGTH_PREFIX_BYTES, LENGTH_PREFIX_BYTES + length)
}

/** Two items of different sizes in one bucket produce the same ciphertext length (rule 6). */
export function sameBucket(a: number, b: number): boolean {
  return sizeBucket(a) === sizeBucket(b)
}
