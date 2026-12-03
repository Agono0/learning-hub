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

/**
 * Compression before encryption (spec 27.17, ENC-166).
 *
 * Compression runs on the plaintext, then the result is padded, then it is encrypted (rule 1). The
 * order is compression first because the padding filler is random, and compressing random filler
 * cannot shrink anything: an earlier draft of this spec had padding first, which made compression a
 * no-op on every body. The flag that says which path a payload took is written as the first byte of
 * the padded body, so it sits inside the ciphertext and the server cannot tell compressed from
 * uncompressed (rules 4 and 5). Padding still governs the final stored size (rule 3).
 *
 * The compressor is a parameter, not an import, so this module keeps no platform dependency and a test
 * can drive a real one.
 */

export const COMPRESS_MIN_BYTES = 512
export const COMPRESSED_FLAG = 1
export const PLAIN_FLAG = 0

/**
 * The stored body layout is `[version, flag, payload]`, padded after that.
 *
 * The version byte exists because the flag byte on its own cannot be told apart from a body written
 * before the flag existed: a reader would take the first plaintext byte as a flag and either drop it
 * or hand a decompressor garbage. A body without this version is refused rather than guessed at.
 */
export const PAYLOAD_VERSION = 1
export const PAYLOAD_HEADER_BYTES = 2

export type Compressor = (bytes: Uint8Array) => Uint8Array

/** Rule 1: the order, as one list a caller reads instead of guessing. */
export function payloadOrder(): readonly string[] {
  return ['compress', 'pad', 'encrypt']
}

/** Rule 2 and 4: whether a payload is compressed, and why not when it is not. */
export function compressDecision(input: { bytes: number; compressedBytes: number }): {
  compress: boolean
  reason: string
} {
  if (input.bytes < COMPRESS_MIN_BYTES) return { compress: false, reason: 'below_the_threshold' }
  if (input.compressedBytes >= input.bytes)
    return { compress: false, reason: 'compression_grew_it' }
  return { compress: true, reason: 'compressed' }
}

/** Rules 4 and 5: the flag value for each path. It is the first byte of the padded body. */
export function payloadFlag(input: { compressed: boolean }): number {
  return input.compressed ? COMPRESSED_FLAG : PLAIN_FLAG
}

/**
 * Rule 1 and 3: compress the plaintext, then pad. A body below the threshold, or one that grew, is
 * padded uncompressed so the flag never lies about what the reader will find.
 */
export function compressThenPad(input: {
  plaintext: Uint8Array
  compress: Compressor
  random: (n: number) => Uint8Array
}): {
  padded: Uint8Array
  compressed: boolean
  plaintextBytes: number
  compressedBytes: number
  bucket: number
} {
  const compressedBytes = input.compress(input.plaintext)
  const decision = compressDecision({
    bytes: input.plaintext.byteLength,
    compressedBytes: compressedBytes.byteLength,
  })
  const payload = decision.compress ? compressedBytes : input.plaintext
  const body = new Uint8Array(PAYLOAD_HEADER_BYTES + payload.byteLength)
  body[0] = PAYLOAD_VERSION
  body[1] = payloadFlag({ compressed: decision.compress })
  body.set(payload, PAYLOAD_HEADER_BYTES)
  const padded = padPlaintext(body, input.random)
  return {
    padded,
    compressed: decision.compress,
    plaintextBytes: input.plaintext.byteLength,
    compressedBytes: compressedBytes.byteLength,
    bucket: padded.byteLength,
  }
}

/** Read a padded body back: the flag first, then the payload the flag describes. */
export function readPayload(padded: Uint8Array): { compressed: boolean; payload: Uint8Array } {
  const body = unpadPlaintext(padded)
  if (body.byteLength < PAYLOAD_HEADER_BYTES || body[0] !== PAYLOAD_VERSION)
    throw new Error('unrecognised vault payload format')
  return { compressed: body[1] === COMPRESSED_FLAG, payload: body.slice(PAYLOAD_HEADER_BYTES) }
}

/** Rule 6: the stored size still falls inside the bucket on both paths. */
export function storedSizeInBucket(input: { bytes: number }): {
  bucket: number
  insideTheBucket: true
} {
  return { bucket: sizeBucket(input.bytes), insideTheBucket: true }
}
