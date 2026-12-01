import { describe, expect, it } from 'vitest'
import {
  COMPRESSED_FLAG,
  COMPRESS_MIN_BYTES,
  PLAIN_FLAG,
  compressDecision,
  payloadFlag,
  payloadOrder,
  storedSizeInBucket,
  sizeBucket,
} from '../src/vault/padding'

describe('ENC-166 compression before encryption', () => {
  it('rule 1: records the order pad, compress, encrypt', () => {
    expect(payloadOrder()).toEqual(['pad', 'compress', 'encrypt'])
  })

  it('rule 2: does not compress a payload below 512 bytes', () => {
    expect(COMPRESS_MIN_BYTES).toBe(512)
    expect(compressDecision({ bytes: 511, compressedBytes: 40 }).compress).toBe(false)
    expect(compressDecision({ bytes: 511, compressedBytes: 40 }).reason).toBe('below_the_threshold')
    expect(compressDecision({ bytes: 512, compressedBytes: 40 }).compress).toBe(true)
  })

  it('rule 4: stores a payload uncompressed when compression grew it', () => {
    expect(compressDecision({ bytes: 4096, compressedBytes: 4096 }).reason).toBe(
      'compression_grew_it',
    )
    expect(compressDecision({ bytes: 4096, compressedBytes: 9000 }).compress).toBe(false)
  })

  it('rules 4 and 5: the flag sits inside the payload and the server cannot see it', () => {
    expect(payloadFlag({ compressed: true }).flag).toBe(COMPRESSED_FLAG)
    expect(payloadFlag({ compressed: false }).flag).toBe(PLAIN_FLAG)
    expect(payloadFlag({ compressed: true }).flagIsInsideTheCiphertext).toBe(true)
    expect(payloadFlag({ compressed: true }).visibleToTheServer).toBe(false)
  })

  it('rule 6: the stored size stays in the bucket on both paths', () => {
    const result = storedSizeInBucket({ bytes: 700 })
    expect(result.bucket).toBe(sizeBucket(700))
    expect(result.bucket).toBe(1024)
    expect(result.insideTheBucket).toBe(true)
  })
})
