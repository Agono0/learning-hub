import { describe, expect, it } from 'vitest'
import { ChunkError, LAN_CHUNK_CAP_BYTES, sha256HexBytes } from '../src/local-sync/chunks'
import {
  buildSessionManifest,
  diffManifestForResume,
  validateSessionManifest,
  type SessionManifest,
} from '../src/local-sync/manifest-adapter'

function filled(length: number, seed = 5): Uint8Array {
  const out = new Uint8Array(length)
  for (let i = 0; i < length; i++) out[i] = (seed + i * 17) % 256
  return out
}

async function sampleManifest(): Promise<SessionManifest> {
  const big = new Uint8Array(300_000)
  for (let offset = 0; offset < big.length; offset += 65_536) {
    globalThis.crypto.getRandomValues(big.subarray(offset, Math.min(offset + 65_536, big.length)))
  }
  const { manifest } = await buildSessionManifest('sess-9', [filled(100, 1), big], {
    targetBytes: 64 * 1024,
  })
  return manifest
}

describe('buildSessionManifest', () => {
  it('produces a manifest that validates and matches the plaintext checksums', async () => {
    const records = [filled(100, 1), filled(2048, 2)]
    const { manifest, payloads } = await buildSessionManifest('sess-1', records)
    expect(validateSessionManifest(manifest)).toEqual(manifest)
    expect(manifest.records).toHaveLength(2)
    for (let i = 0; i < records.length; i++) {
      expect(manifest.records[i].sha256).toBe(await sha256HexBytes(records[i]))
      expect(manifest.records[i].byteLength).toBe(records[i].length)
    }
    expect(payloads).toHaveLength(manifest.chunks.length)
    expect(manifest.sessionId).toBe('sess-1')
  })

  it('rejects building with a target above the hard cap', async () => {
    await expect(
      buildSessionManifest('sess-1', [filled(10)], { targetBytes: LAN_CHUNK_CAP_BYTES + 1 }),
    ).rejects.toMatchObject({ code: 'bad_chunk' })
  })
})

describe('validateSessionManifest', () => {
  it('rejects a manifest with an unknown encoding marker', async () => {
    const manifest = await sampleManifest()
    const broken = { ...manifest, chunks: [{ ...manifest.chunks[0], encoding: 'zstd' }] }
    expect(() => validateSessionManifest(broken)).toThrowError(ChunkError)
  })

  it('rejects a chunk above the hard cap before allocation', async () => {
    const manifest = await sampleManifest()
    const broken = {
      ...manifest,
      chunks: [{ ...manifest.chunks[0], byteLength: LAN_CHUNK_CAP_BYTES + 1 }],
    }
    expect(() => validateSessionManifest(broken)).toThrowError(ChunkError)
  })

  it('rejects non-contiguous record coverage', async () => {
    const manifest = await sampleManifest()
    const multi = manifest.chunks.filter((c) => c.recordIndex === 1)
    expect(multi.length).toBeGreaterThan(1)
    const broken = {
      ...manifest,
      chunks: manifest.chunks.filter((c) => c.index !== multi[1].index),
    }
    expect(() => validateSessionManifest(broken)).toThrowError(ChunkError)
  })

  it('rejects a chunk that references an unknown record', async () => {
    const manifest = await sampleManifest()
    const broken = { ...manifest, chunks: [{ ...manifest.chunks[0], recordIndex: 99 }] }
    expect(() => validateSessionManifest(broken)).toThrowError(ChunkError)
  })

  it('rejects a wrong shape outright', () => {
    expect(() => validateSessionManifest({ v: 2 })).toThrowError(ChunkError)
    expect(() => validateSessionManifest(null)).toThrowError(ChunkError)
  })
})

describe('diffManifestForResume (LSYN-004 rule 4)', () => {
  it('skips chunks whose checksums already landed', async () => {
    const manifest = await sampleManifest()
    const landed = new Set(manifest.chunks.slice(0, 2).map((c) => c.sha256))
    const remaining = diffManifestForResume(manifest, landed)
    expect(remaining).toHaveLength(manifest.chunks.length - 2)
    expect(remaining[0].index).toBe(manifest.chunks[2].index)
  })

  it('returns everything when nothing landed and nothing when all landed', async () => {
    const manifest = await sampleManifest()
    expect(diffManifestForResume(manifest, new Set())).toHaveLength(manifest.chunks.length)
    expect(
      diffManifestForResume(manifest, new Set(manifest.chunks.map((c) => c.sha256))),
    ).toHaveLength(0)
  })
})
