import { describe, expect, it } from 'vitest'
import {
  ADAPTIVE_CHUNK_FLOOR_BYTES,
  AdaptiveChunkSizer,
  assertChunkSizeWithinCap,
  CHUNK_ENCODINGS,
  ChunkError,
  COMPRESSION_MIN_BYTES,
  LAN_CHUNK_CAP_BYTES,
  LAN_CHUNK_TARGET_BYTES,
  prepareChunkPayload,
  reassembleRecord,
  splitRecords,
  validateChunkHeader,
  verifyAndDecodeChunk,
  type ChunkHeader,
} from '../src/local-sync/chunks'

function filled(length: number, seed = 7): Uint8Array {
  const out = new Uint8Array(length)
  for (let i = 0; i < length; i++) out[i] = (seed + i * 31) % 256
  return out
}

function compressible(length: number): Uint8Array {
  const out = new Uint8Array(length)
  for (let i = 0; i < length; i++) out[i] = 97 // 'a' repeated compresses well
  return out
}

async function roundTrip(headers: ChunkHeader[], payloads: Uint8Array[]) {
  const byRecord = new Map<number, { header: ChunkHeader; plain: Uint8Array }[]>()
  for (let i = 0; i < headers.length; i++) {
    const plain = await verifyAndDecodeChunk(headers[i], payloads[i])
    const list = byRecord.get(headers[i].recordIndex) ?? []
    list.push({ header: headers[i], plain })
    byRecord.set(headers[i].recordIndex, list)
  }
  return byRecord
}

describe('prepareChunkPayload (LSYN-068 rule 2)', () => {
  it('leaves sub-1KB payloads raw even when they would compress', async () => {
    const { encoding, payload } = await prepareChunkPayload(compressible(COMPRESSION_MIN_BYTES - 1))
    expect(encoding).toBe('identity')
    expect(payload.length).toBe(COMPRESSION_MIN_BYTES - 1)
  })

  it('compresses a large compressible payload when it wins', async () => {
    const { encoding, payload } = await prepareChunkPayload(compressible(64 * 1024))
    expect(encoding).toBe('gzip')
    expect(payload.length).toBeLessThan(64 * 1024)
  })

  it('keeps incompressible content raw because gzip would not win', async () => {
    const random = new Uint8Array(64 * 1024)
    globalThis.crypto.getRandomValues(random)
    const { encoding } = await prepareChunkPayload(random)
    expect(encoding).toBe('identity')
  })

  it('never compresses content the caller marks already compressed', async () => {
    const { encoding } = await prepareChunkPayload(compressible(64 * 1024), {
      alreadyCompressed: true,
    })
    expect(encoding).toBe('identity')
  })
})

describe('receiver-side validation (LSYN-068 rule 3, LSYN-069 rule 3)', () => {
  it('rejects an unknown encoding marker as bad_chunk', () => {
    const header = {
      sessionId: 's1',
      index: 0,
      recordIndex: 0,
      recordOffset: 0,
      plainLength: 1,
      encoding: 'zstd',
      byteLength: 1,
      sha256: 'a'.repeat(64),
    }
    expect(() => validateChunkHeader(header)).toThrowError(ChunkError)
    try {
      validateChunkHeader(header)
    } catch (error) {
      expect((error as ChunkError).code).toBe('bad_chunk')
    }
  })

  it('rejects an oversized chunk before allocation', () => {
    expect(() => assertChunkSizeWithinCap(LAN_CHUNK_CAP_BYTES + 1)).toThrowError(ChunkError)
    expect(() => assertChunkSizeWithinCap(LAN_CHUNK_CAP_BYTES)).not.toThrow()
  })

  it('rejects a payload whose checksum does not match before decoding', async () => {
    const { headers, payloads } = await splitRecords('s1', [filled(2048)])
    const tampered = new Uint8Array(payloads[0])
    tampered[0] = tampered[0] ^ 0xff
    await expect(verifyAndDecodeChunk(headers[0], tampered)).rejects.toMatchObject({
      code: 'bad_chunk',
    })
  })
})

describe('split and reassembly (LSYN-069 rules 1 and 2)', () => {
  it('round-trips records at the boundary sizes cap-1, cap and cap+1', async () => {
    const records = [
      filled(LAN_CHUNK_CAP_BYTES - 1, 11),
      filled(LAN_CHUNK_CAP_BYTES, 12),
      filled(LAN_CHUNK_CAP_BYTES + 1, 13),
    ]
    const { headers, payloads } = await splitRecords('s1', records)
    for (const header of headers) assertChunkSizeWithinCap(header.byteLength)
    const byRecord = await roundTrip(headers, payloads)
    for (let i = 0; i < records.length; i++) {
      expect(Buffer.from(reassembleRecord(byRecord.get(i)!)).equals(Buffer.from(records[i]))).toBe(
        true,
      )
    }
  })

  it('splits a large record across chunks with contiguous offsets', async () => {
    const target = 4096
    const record = filled(target * 3 + 100, 21)
    const { headers } = await splitRecords('s1', [record], { targetBytes: target })
    expect(headers).toHaveLength(4)
    expect(headers.map((h) => h.recordOffset)).toEqual([0, target, target * 2, target * 3])
    expect(headers.reduce((sum, h) => sum + h.plainLength, 0)).toBe(record.length)
  })

  it('keeps one record slice per chunk and honors a BLE-sized target', async () => {
    const { headers } = await splitRecords('s1', [filled(300, 1), filled(300, 2)], {
      targetBytes: 512,
    })
    expect(headers).toHaveLength(2)
    expect(headers[0].recordIndex).toBe(0)
    expect(headers[1].recordIndex).toBe(1)
  })

  it('rejects a target above the hard cap', async () => {
    await expect(
      splitRecords('s1', [filled(10)], { targetBytes: LAN_CHUNK_CAP_BYTES + 1 }),
    ).rejects.toMatchObject({ code: 'bad_chunk' })
  })

  it('rejects reassembly with a gap in the offsets', () => {
    const header = (offset: number): ChunkHeader => ({
      sessionId: 's',
      index: 0,
      recordIndex: 0,
      recordOffset: offset,
      plainLength: 4,
      encoding: 'identity',
      byteLength: 4,
      sha256: 'a'.repeat(64),
    })
    expect(() => reassembleRecord([{ header: header(4), plain: filled(4) }])).toThrowError(
      ChunkError,
    )
  })
})

describe('AdaptiveChunkSizer (LSYN-069 rule 4)', () => {
  it('shrinks on failure bursts and never grows within a session', () => {
    const sizer = new AdaptiveChunkSizer()
    expect(sizer.target()).toBe(LAN_CHUNK_TARGET_BYTES)
    expect(sizer.recordFailures(1)).toBe(LAN_CHUNK_TARGET_BYTES / 2)
    expect(sizer.recordFailures(3)).toBe(ADAPTIVE_CHUNK_FLOOR_BYTES)
    expect(sizer.recordFailures(0)).toBe(ADAPTIVE_CHUNK_FLOOR_BYTES)
    expect(sizer.target()).toBe(ADAPTIVE_CHUNK_FLOOR_BYTES)
  })
})

describe('encoding markers', () => {
  it('exposes exactly the documented markers', () => {
    expect([...CHUNK_ENCODINGS]).toEqual(['identity', 'gzip'])
  })
})
