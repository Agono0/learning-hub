/**
 * Tests for the sound pack import pipeline (AMB-1904): zip archives and
 * manifest+picked files, size cap, hash verification, licence enforcement,
 * traversal safety and version replacement.
 *
 * Fixture zips are built in-test (stored and deflate entries); the import
 * parser reads sizes and names from the central directory and relies on
 * the manifest SHA-256 as the integrity authority (AMB-102 rule 2), so
 * fixture CRC fields are zero.
 */

import { describe, expect, it } from 'vitest'
import {
  importPackFromArchive,
  importPackFromFiles,
  parseZipEntries,
  PACK_MANIFEST_NAME,
} from '../src/audio/pack-import'
import { PACK_MAX_BYTES, type InstalledPackRecord } from '../src/audio/packs'

// ─── Fixture helpers ────────────────────────────────────────────────────────

async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', data.slice().buffer as ArrayBuffer)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

interface FixtureEntry {
  name: string
  data: Uint8Array
  method?: 0 | 8
}

/** Builds a minimal zip: local headers, central directory, EOCD. */
async function makeZip(entries: FixtureEntry[]): Promise<Uint8Array> {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0
  for (const entry of entries) {
    const name = encoder.encode(entry.name)
    const method = entry.method ?? 0
    let data = entry.data
    if (method === 8) {
      const stream = new Blob([data.slice().buffer as ArrayBuffer])
        .stream()
        .pipeThrough(new CompressionStream('deflate-raw'))
      data = new Uint8Array(await new Response(stream).arrayBuffer())
    }
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(8, method, true)
    local.setUint32(18, data.length, true)
    local.setUint32(22, entry.data.length, true)
    local.setUint16(26, name.length, true)
    parts.push(new Uint8Array(local.buffer), name, data)

    const central = new DataView(new ArrayBuffer(46))
    central.setUint32(0, 0x02014b50, true)
    central.setUint16(4, 20, true)
    central.setUint16(6, 20, true)
    central.setUint16(10, method, true)
    central.setUint32(20, data.length, true)
    central.setUint32(24, entry.data.length, true)
    central.setUint16(28, name.length, true)
    central.setUint32(42, offset, true)
    centrals.push(new Uint8Array(central.buffer), name)
    offset += 30 + name.length + data.length
  }
  const cdOffset = offset
  const cdSize = centrals.reduce((n, c) => n + c.length, 0)
  const eocd = new DataView(new ArrayBuffer(22))
  eocd.setUint32(0, 0x06054b50, true)
  eocd.setUint16(8, entries.length, true)
  eocd.setUint16(10, entries.length, true)
  eocd.setUint32(12, cdSize, true)
  eocd.setUint32(16, cdOffset, true)
  const total = cdOffset + cdSize + 22
  const zip = new Uint8Array(total)
  let at = 0
  for (const p of [...parts, ...centrals, new Uint8Array(eocd.buffer)]) {
    zip.set(p, at)
    at += p.length
  }
  return zip
}

const AUDIO_A = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])
const AUDIO_B = new Uint8Array([9, 8, 7, 6, 5, 4, 3, 2, 1])

async function goodManifest(): Promise<object> {
  return {
    id: 'rain-pack',
    version: 1,
    name: 'Rain Pack',
    author: 'Field Recordings Co',
    files: [
      {
        path: 'rain/loop.ogg',
        bytes: AUDIO_A.length,
        sha256: await sha256Hex(AUDIO_A),
        license: 'CC0',
      },
      {
        path: 'thunder/hit.ogg',
        bytes: AUDIO_B.length,
        sha256: await sha256Hex(AUDIO_B),
        license: 'CC-BY',
        credit: 'Thunder by Jane',
      },
    ],
  }
}

async function goodZip(method?: 0 | 8): Promise<Uint8Array> {
  const manifest = new TextEncoder().encode(JSON.stringify(await goodManifest()))
  return makeZip([
    { name: PACK_MANIFEST_NAME, data: manifest },
    { name: 'rain/loop.ogg', data: AUDIO_A, method },
    { name: 'thunder/hit.ogg', data: AUDIO_B, method },
  ])
}

const NOW = '2026-11-29T06:00:00.000Z'
const NONE: InstalledPackRecord[] = []

// ─── Zip reader ─────────────────────────────────────────────────────────────

describe('parseZipEntries', () => {
  it('extracts stored and deflated entries', async () => {
    const zip = await makeZip([
      { name: 'a.txt', data: new Uint8Array([65, 66]) },
      { name: 'b.txt', data: new Uint8Array(1000).fill(67), method: 8 },
    ])
    const entries = await parseZipEntries(zip)
    expect(entries.map((e) => e.name)).toEqual(['a.txt', 'b.txt'])
    expect(entries[1].data.length).toBe(1000)
    expect(entries[1].data[0]).toBe(67)
  })

  it('refuses traversal, absolute and backslash entry names', async () => {
    for (const bad of ['../evil', '/abs', 'a\\b', 'x//y']) {
      const zip = await makeZip([{ name: bad, data: new Uint8Array([1]) }])
      await expect(parseZipEntries(zip)).rejects.toThrow('unsafe entry name')
    }
  })

  it('refuses duplicate entries and non-zip bytes', async () => {
    const dup = await makeZip([
      { name: 'a', data: new Uint8Array([1]) },
      { name: 'a', data: new Uint8Array([2]) },
    ])
    await expect(parseZipEntries(dup)).rejects.toThrow('duplicate entry')
    await expect(parseZipEntries(new Uint8Array([1, 2, 3]))).rejects.toThrow('not a zip')
  })
})

// ─── Archive import ─────────────────────────────────────────────────────────

describe('importPackFromArchive', () => {
  it('imports a valid pack and marks it imported with author and licences', async () => {
    const report = await importPackFromArchive(await goodZip(), NONE, NOW)
    if (!report.ok) throw new Error(`expected ok: ${report.errors.join(', ')}`)
    expect(report.manifest.id).toBe('rain-pack')
    expect(report.record.imported).toBe(true)
    expect(report.record.author).toBe('Field Recordings Co')
    expect(report.record.licenses).toEqual(['CC0', 'CC-BY'])
    expect(report.record.bytes).toBe(AUDIO_A.length + AUDIO_B.length)
    expect(report.files.size).toBe(2)
    expect(report.replacedVersion).toBeUndefined()
  })

  it('imports a deflated archive', async () => {
    const report = await importPackFromArchive(await goodZip(8), NONE, NOW)
    expect(report.ok).toBe(true)
  })

  it('refuses an archive over the 8 MB cap (AMB-1904 rule 1)', async () => {
    const big = new Uint8Array(PACK_MAX_BYTES + 1)
    const report = await importPackFromArchive(big, NONE, NOW)
    expect(report.ok).toBe(false)
    if (!report.ok) expect(report.errors[0]).toContain('8 MB')
  })

  it('refuses when the manifest is missing, invalid JSON, or invalid', async () => {
    const noManifest = await makeZip([{ name: 'a.ogg', data: AUDIO_A }])
    const r1 = await importPackFromArchive(noManifest, NONE, NOW)
    expect(r1.ok).toBe(false)
    if (!r1.ok) expect(r1.errors[0]).toContain(PACK_MANIFEST_NAME)

    const badJson = await makeZip([
      { name: PACK_MANIFEST_NAME, data: new TextEncoder().encode('{nope') },
      { name: 'a.ogg', data: AUDIO_A },
    ])
    const r2 = await importPackFromArchive(badJson, NONE, NOW)
    expect(r2.ok).toBe(false)
    if (!r2.ok) expect(r2.errors[0]).toContain('not valid JSON')

    const noLicense = {
      id: 'x',
      version: 1,
      name: 'X',
      files: [{ path: 'a.ogg', bytes: 1, sha256: '0'.repeat(64) }],
    }
    const zip = await makeZip([
      { name: PACK_MANIFEST_NAME, data: new TextEncoder().encode(JSON.stringify(noLicense)) },
      { name: 'a.ogg', data: new Uint8Array([0]) },
    ])
    const r3 = await importPackFromArchive(zip, NONE, NOW)
    expect(r3.ok).toBe(false)
    if (!r3.ok) expect(r3.errors[0]).toContain('license is required')
  })

  it('refuses a hash mismatch and a file missing from the archive', async () => {
    const manifest = await goodManifest()
    ;(manifest as { files: { sha256: string }[] }).files[0].sha256 = 'f'.repeat(64)
    const mBytes = new TextEncoder().encode(JSON.stringify(manifest))
    const zip = await makeZip([
      { name: PACK_MANIFEST_NAME, data: mBytes },
      { name: 'rain/loop.ogg', data: AUDIO_A },
      { name: 'thunder/hit.ogg', data: AUDIO_B },
    ])
    const r1 = await importPackFromArchive(zip, NONE, NOW)
    expect(r1.ok).toBe(false)
    if (!r1.ok) expect(r1.errors[0]).toContain('SHA-256')

    const manifest2 = await goodManifest()
    const m2 = new TextEncoder().encode(JSON.stringify(manifest2))
    const zip2 = await makeZip([
      { name: PACK_MANIFEST_NAME, data: m2 },
      { name: 'rain/loop.ogg', data: AUDIO_A },
    ])
    const r2 = await importPackFromArchive(zip2, NONE, NOW)
    expect(r2.ok).toBe(false)
    if (!r2.ok) expect(r2.errors[0]).toContain('missing from the pack')
  })

  it('warns about unlisted archive entries instead of refusing', async () => {
    const mBytes = new TextEncoder().encode(JSON.stringify(await goodManifest()))
    const zip = await makeZip([
      { name: PACK_MANIFEST_NAME, data: mBytes },
      { name: 'rain/loop.ogg', data: AUDIO_A },
      { name: 'thunder/hit.ogg', data: AUDIO_B },
      { name: 'README.txt', data: new Uint8Array([82]) },
    ])
    const report = await importPackFromArchive(zip, NONE, NOW)
    expect(report.ok).toBe(true)
    expect(report.warnings.some((w) => w.includes('README.txt'))).toBe(true)
  })

  it('refuses the same or a lower version and replaces a lower one', async () => {
    const installed: InstalledPackRecord[] = [
      {
        id: 'rain-pack',
        version: 2,
        bytes: 1,
        licenses: ['CC0'],
        installedAt: NOW,
        imported: true,
      },
    ]
    const r1 = await importPackFromArchive(await goodZip(), installed, NOW)
    expect(r1.ok).toBe(false)
    if (!r1.ok) expect(r1.errors[0]).toContain('already installed at version 2')

    const upgraded = await goodManifest()
    ;(upgraded as { version: number }).version = 3
    const mBytes = new TextEncoder().encode(JSON.stringify(upgraded))
    const zip = await makeZip([
      { name: PACK_MANIFEST_NAME, data: mBytes },
      { name: 'rain/loop.ogg', data: AUDIO_A },
      { name: 'thunder/hit.ogg', data: AUDIO_B },
    ])
    const r2 = await importPackFromArchive(zip, installed, NOW)
    expect(r2.ok).toBe(true)
    if (r2.ok) expect(r2.replacedVersion).toBe(2)
  })
})

// ─── Manifest + picked files import ─────────────────────────────────────────

describe('importPackFromFiles', () => {
  it('imports a manifest with picked files', async () => {
    const files = new Map<string, Uint8Array>([
      ['rain/loop.ogg', AUDIO_A],
      ['thunder/hit.ogg', AUDIO_B],
    ])
    const report = await importPackFromFiles(await goodManifest(), files, NONE, NOW)
    expect(report.ok).toBe(true)
    if (report.ok) expect(report.files.get('rain/loop.ogg')).toEqual(AUDIO_A)
  })

  it('refuses when a picked file is missing', async () => {
    const files = new Map<string, Uint8Array>([['rain/loop.ogg', AUDIO_A]])
    const report = await importPackFromFiles(await goodManifest(), files, NONE, NOW)
    expect(report.ok).toBe(false)
    if (!report.ok) expect(report.errors[0]).toContain('thunder/hit.ogg')
  })
})

// ─── Decompression budget (offline import safety) ────────────────────────────

/** Rewrites an entry's declared sizes in both headers, to fake a hostile archive. */
function patchEntrySizes(
  zip: Uint8Array,
  entryName: string,
  sizes: { declared?: number; compressed?: number },
): Uint8Array {
  const out = zip.slice()
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength)
  const name = new TextEncoder().encode(entryName)
  const matches = (at: number, len: number) =>
    len === name.length && out.subarray(at, at + len).every((b, k) => b === name[k])
  for (let i = 0; i + 30 < out.length; i++) {
    if (view.getUint32(i, true) !== 0x04034b50) continue
    const nameLen = view.getUint16(i + 26, true)
    if (!matches(i + 30, nameLen)) continue
    if (sizes.compressed !== undefined) view.setUint32(i + 18, sizes.compressed, true)
    if (sizes.declared !== undefined) view.setUint32(i + 22, sizes.declared, true)
  }
  for (let i = 0; i + 46 < out.length; i++) {
    if (view.getUint32(i, true) !== 0x02014b50) continue
    const nameLen = view.getUint16(i + 28, true)
    if (!matches(i + 46, nameLen)) continue
    if (sizes.compressed !== undefined) view.setUint32(i + 20, sizes.compressed, true)
    if (sizes.declared !== undefined) view.setUint32(i + 24, sizes.declared, true)
  }
  return out
}

describe('decompression budget', () => {
  // A zip bomb: zeros deflate about 1000:1, so a 256 KB entry fits in a few
  // hundred bytes and still expands past a small budget. The production budget
  // is 4x the archive cap; the test passes its own so it stays cheap.
  const budget = 64 * 1024

  it('refuses a deflated entry that expands past the budget instead of buffering it', async () => {
    const bomb = await makeZip([{ name: 'bomb.ogg', data: new Uint8Array(256 * 1024), method: 8 }])
    expect(bomb.byteLength).toBeLessThan(budget)
    await expect(parseZipEntries(bomb, { maxUncompressedBytes: budget })).rejects.toThrow(
      /budget|past its declared/i,
    )
  })

  it('refuses an entry that declares more than the budget before inflating it', async () => {
    const zip = await makeZip([{ name: 'rain/loop.ogg', data: AUDIO_A, method: 8 }])
    const lying = patchEntrySizes(zip, 'rain/loop.ogg', { declared: 4 * budget })
    await expect(parseZipEntries(lying, { maxUncompressedBytes: budget })).rejects.toThrow(
      /budget|declares/i,
    )
  })

  it('refuses a stored entry whose declared size exceeds the bytes it carries', async () => {
    const zip = await makeZip([{ name: 'rain/loop.ogg', data: AUDIO_A }])
    const lying = patchEntrySizes(zip, 'rain/loop.ogg', { declared: PACK_MAX_BYTES })
    await expect(parseZipEntries(lying)).rejects.toThrow(
      /declares|declared|does not match|truncated/i,
    )
  })

  it('refuses an entry whose data runs past the end of the archive', async () => {
    const zip = await makeZip([{ name: 'rain/loop.ogg', data: AUDIO_A }])
    const cut = patchEntrySizes(zip, 'rain/loop.ogg', { compressed: 4096 })
    await expect(parseZipEntries(cut)).rejects.toThrow(/truncated|past the end|does not match/i)
  })

  it('still reads an ordinary small archive with the default budget', async () => {
    const entries = await parseZipEntries(await goodZip(8))
    expect(entries.map((e) => e.name)).toContain('rain/loop.ogg')
  })
})
