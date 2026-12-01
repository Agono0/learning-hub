import { deflateSync, inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import {
  COMPRESSED_FLAG,
  COMPRESS_MIN_BYTES,
  PAYLOAD_HEADER_BYTES,
  PAYLOAD_VERSION,
  PLAIN_FLAG,
  compressDecision,
  compressThenPad,
  padPlaintext,
  payloadFlag,
  payloadOrder,
  readPayload,
  sizeBucket,
  storedSizeInBucket,
} from '../src/vault/padding'

const compress = (bytes: Uint8Array): Uint8Array => new Uint8Array(deflateSync(Buffer.from(bytes)))
const decompress = (bytes: Uint8Array): Uint8Array =>
  new Uint8Array(inflateSync(Buffer.from(bytes)))
const random = (n: number): Uint8Array => {
  const out = new Uint8Array(n)
  for (let index = 0; index < n; index += 1) out[index] = (index * 31 + 7) % 256
  return out
}

describe('ENC-166 compression before encryption', () => {
  it('rule 1: records the order compress, pad, encrypt', () => {
    expect(payloadOrder()).toEqual(['compress', 'pad', 'encrypt'])
  })

  it('rule 1 and 3: a compressible body is measurably smaller after the compress-then-pad path', () => {
    const plaintext = new Uint8Array(
      Buffer.from('the vault keeps this note and nothing else about it. '.repeat(120)),
    )
    expect(plaintext.byteLength).toBeGreaterThan(4096)

    const result = compressThenPad({ plaintext, compress, random })

    // The behaviour, not the call order: compression actually shrank the body.
    expect(result.compressed).toBe(true)
    expect(result.compressedBytes).toBeLessThan(result.plaintextBytes / 2)
    expect(result.bucket).toBeLessThan(sizeBucket(plaintext.byteLength + 1))

    // And the content survives the round trip through the flag and the padding.
    const read = readPayload(result.padded)
    expect(read.compressed).toBe(true)
    expect(decompress(read.payload)).toEqual(plaintext)
  })

  it('rule 2: does not compress a payload below 512 bytes', () => {
    expect(COMPRESS_MIN_BYTES).toBe(512)
    const small = new Uint8Array(100).fill(7)
    const result = compressThenPad({ plaintext: small, compress, random })
    expect(result.compressed).toBe(false)
    expect(compressDecision({ bytes: 511, compressedBytes: 40 }).reason).toBe('below_the_threshold')
    expect(compressDecision({ bytes: 512, compressedBytes: 40 }).compress).toBe(true)
  })

  it('rule 4: a payload that grew is stored uncompressed, and the flag says so', () => {
    const noise = new Uint8Array(4096)
    for (let index = 0; index < noise.byteLength; index += 1) noise[index] = (index * 97) % 251
    const grow = (bytes: Uint8Array): Uint8Array => {
      const out = new Uint8Array(bytes.byteLength + 16)
      out.set(bytes, 16)
      return out
    }
    const result = compressThenPad({ plaintext: noise, compress: grow, random })
    expect(result.compressed).toBe(false)
    const read = readPayload(result.padded)
    expect(read.compressed).toBe(false)
    expect(read.payload).toEqual(noise)
    expect(compressDecision({ bytes: 4096, compressedBytes: 4112 }).reason).toBe(
      'compression_grew_it',
    )
  })

  it('rules 4 and 5: the header sits inside the padded body, version then flag', () => {
    expect(payloadFlag({ compressed: true })).toBe(COMPRESSED_FLAG)
    expect(payloadFlag({ compressed: false })).toBe(PLAIN_FLAG)
    const small = new Uint8Array(64).fill(3)
    const result = compressThenPad({ plaintext: small, compress, random })
    // The four length-prefix bytes come first, then the header this format pins.
    expect(result.padded[4]).toBe(PAYLOAD_VERSION)
    expect(result.padded[5]).toBe(PLAIN_FLAG)
    expect(PAYLOAD_HEADER_BYTES).toBe(2)
  })

  it('pins the stored format, so the next change cannot silently break a stored body', () => {
    const plaintext = new Uint8Array(
      Buffer.from('a body long enough to compress well. '.repeat(60)),
    )
    const result = compressThenPad({ plaintext, compress, random })
    const body = result.padded.slice(4)
    expect(body[0]).toBe(PAYLOAD_VERSION)
    expect(body[1]).toBe(COMPRESSED_FLAG)
    expect(readPayload(result.padded).payload.byteLength).toBe(result.compressedBytes)
  })

  it('refuses a body written by the previous format instead of misreading its first byte', () => {
    // Built by the old producer, not by a hand-written byte string: the previous format was exactly
    // `padPlaintext(plaintext, random)` with no header at all.
    const legacy = padPlaintext(new TextEncoder().encode('legacy body with no header'), random)
    expect(() => readPayload(legacy)).toThrow('unrecognised vault payload format')
    // And what the old reader would have done: taken the first plaintext byte as a flag and dropped
    // it from the payload, which is a silent one-byte truncation when it happened to be 0.
    expect(legacy[4]).toBe('l'.charCodeAt(0))
  })

  it('rule 6: the stored size stays in the bucket on both paths', () => {
    const result = storedSizeInBucket({ bytes: 700 })
    expect(result.bucket).toBe(sizeBucket(700))
    expect(result.bucket).toBe(1024)
    expect(result.insideTheBucket).toBe(true)
  })
})
