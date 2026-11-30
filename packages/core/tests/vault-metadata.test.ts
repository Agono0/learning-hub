/**
 * Metadata leakage (ENC-160 to ENC-163): the two inference lists, no plaintext column in a vault
 * table, size buckets with random length-prefixed padding and a 1 MiB split, batched writes with an
 * idle flush, jitter, no per-keystroke reset and no cover traffic, and random 128-bit ids that carry
 * no meaning with a hard error on collision.
 */
import { describe, expect, it } from 'vitest'
import {
  LEARNABLE,
  NOT_LEARNABLE,
  findPlaintextColumns,
  metadataPolicy,
} from '../src/vault/metadata'
import {
  MAX_ITEM_BYTES,
  bucketSizes,
  padPlaintext,
  sameBucket,
  sizeBucket,
  splitParts,
  unpadPlaintext,
} from '../src/vault/padding'
import { ITEM_ID_BYTES, assertNoCollisions, deviceFingerprint, newItemId } from '../src/vault/ids'
import {
  BATCH_INTERVAL_MS,
  IDLE_FLUSH_MS,
  MAX_JITTER_MS,
  jitterMs,
  onReconnect,
  shouldSendBatch,
} from '../src/vault/sync'

const zeros = (n: number) => new Uint8Array(n)
const ones = (n: number) => new Uint8Array(n).fill(1)

describe('what the server can still infer', () => {
  it('states what is learnable and what is not', () => {
    expect(LEARNABLE.map((l) => l.field)).toEqual([
      'count',
      'times',
      'sizes',
      'envelopeVersion',
      'writingDevice',
      'syncPattern',
    ])
    expect(NOT_LEARNABLE.map((l) => l.field)).toEqual(['titles', 'fieldNames', 'values', 'kinds'])
    expect(metadataPolicy().paragraphKey).toBe('metadata.paragraph')
  })

  it('finds a plaintext column in a vault table', () => {
    expect(findPlaintextColumns(['id', 'ciphertext', 'nonce', 'created_at'])).toEqual([])
    expect(findPlaintextColumns(['id', 'title', 'kind'])).toEqual(['title', 'kind'])
  })
})

describe('size buckets', () => {
  it('grows in doubling steps from 256 bytes to 1 MiB', () => {
    const sizes = bucketSizes()
    expect(sizes[0]).toBe(256)
    expect(sizes[sizes.length - 1]).toBe(MAX_ITEM_BYTES)
    expect(sizes).toContain(512)
    expect(sizes).toContain(1024)
  })

  it('puts 300 and 400 bytes in the same bucket', () => {
    expect(sameBucket(300, 400)).toBe(true)
    expect(sizeBucket(300)).toBe(512)
    expect(sizeBucket(400)).toBe(512)
  })

  it('pads with a length prefix and random filler', () => {
    const a = padPlaintext(new Uint8Array([1, 2, 3]), zeros)
    const b = padPlaintext(new Uint8Array([1, 2, 3]), ones)
    expect(a.byteLength).toBe(256)
    expect(b.byteLength).toBe(256)
    expect(unpadPlaintext(a)).toEqual(new Uint8Array([1, 2, 3]))
    // Same length, different filler: no shared suffix pattern.
    expect(a.slice(7)).not.toEqual(b.slice(7))
  })

  it('splits an item over 1 MiB into parts of at most 1 MiB', () => {
    expect(splitParts(MAX_ITEM_BYTES + 10)).toEqual([MAX_ITEM_BYTES, 10])
    expect(splitParts(10)).toEqual([10])
  })
})

describe('timing of writes', () => {
  it('sends on the interval and on an idle pause', () => {
    expect(BATCH_INTERVAL_MS).toBe(5000)
    expect(IDLE_FLUSH_MS).toBe(2000)
    expect(shouldSendBatch({ lastSendAt: 0, lastKeystrokeAt: 4000, pending: 2 }, 6000)).toEqual({
      send: true,
      reason: 'interval',
    })
    expect(shouldSendBatch({ lastSendAt: 0, lastKeystrokeAt: 2000, pending: 2 }, 4100)).toEqual({
      send: true,
      reason: 'idle',
    })
    expect(shouldSendBatch({ lastSendAt: 0, lastKeystrokeAt: 4000, pending: 2 }, 4600)).toEqual({
      send: false,
    })
  })

  it('does not reset the interval on a keystroke', () => {
    const decision = shouldSendBatch({ lastSendAt: 0, lastKeystrokeAt: 4999, pending: 1 }, 5000)
    expect(decision).toEqual({ send: true, reason: 'interval' })
  })

  it('jitters by up to two seconds and flushes a reconnect in one burst', () => {
    expect(MAX_JITTER_MS).toBe(2000)
    expect(jitterMs(() => 0)).toBe(0)
    expect(jitterMs(() => 0.999999)).toBeLessThanOrEqual(MAX_JITTER_MS)
    expect(onReconnect({ lastSendAt: 0, lastKeystrokeAt: 0, pending: 7 })).toEqual({
      send: true,
      reason: 'offline',
    })
    expect(shouldSendBatch({ lastSendAt: 0, lastKeystrokeAt: 0, pending: 7 }, 9000, false)).toEqual(
      {
        send: false,
      },
    )
  })
})

describe('identifiers', () => {
  it('makes 10,000 ids with no duplicates and no time in them', () => {
    const ids = Array.from({ length: 10_000 }, () => newItemId())
    expect(new Set(ids).size).toBe(10_000)
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/)
    // No ordering: the first bytes of a later id are not greater than an earlier one in general.
    const sorted = [...ids].sort()
    expect(sorted).not.toEqual(ids)
  })

  it('uses 128 bits and refuses a collision', () => {
    expect(ITEM_ID_BYTES).toBe(16)
    expect(() => assertNoCollisions(['a', 'b', 'a'])).toThrow('id collision')
    expect(() => assertNoCollisions(['a', 'b'])).not.toThrow()
  })

  it('shows a device as a short fingerprint, not its raw id', () => {
    expect(deviceFingerprint('Zm9vYmFyMTIzNDU2Nzg5MA')).toBe('ZM9V-YMFY')
    expect(deviceFingerprint('abc')).toBe('ABC0-0000')
  })
})
