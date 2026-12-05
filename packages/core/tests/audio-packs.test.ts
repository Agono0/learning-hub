import { describe, expect, it } from 'vitest'
import {
  PACK_MAX_BYTES,
  fallbackMixerForPackRemoval,
  installRecordFor,
  licenseRequiresCredit,
  mixerPackRequirements,
  packStorageSummary,
  validatePackManifest,
  verifyPackFile,
} from '../src/audio/packs'

const validFile = {
  path: 'rain/loop.ogg',
  bytes: 120_000,
  sha256: 'a'.repeat(64),
  license: 'CC0',
}

const validManifest = {
  id: 'rain-studio',
  version: 1,
  name: 'Rain Studio',
  files: [validFile],
}

describe('validatePackManifest', () => {
  it('accepts a well-formed manifest', () => {
    const res = validatePackManifest(validManifest)
    expect(res.ok).toBe(true)
  })

  it('refuses a pack when any file has no license (AMB-102 rule 1)', () => {
    const noLicense = { ...validFile }
    delete (noLicense as Record<string, unknown>).license
    const res = validatePackManifest({ ...validManifest, files: [noLicense] })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.errors.join(' ')).toMatch(/license is required/)
  })

  it('refuses disallowed licenses (AMB-1905 rule 2)', () => {
    const res = validatePackManifest({
      ...validManifest,
      files: [{ ...validFile, license: 'proprietary' }],
    })
    expect(res.ok).toBe(false)
  })

  it('requires credit for CC-BY and CC-BY-SA (AMB-1905 rule 3)', () => {
    const res = validatePackManifest({
      ...validManifest,
      files: [{ ...validFile, license: 'CC-BY' }],
    })
    expect(res.ok).toBe(false)
    const ok = validatePackManifest({
      ...validManifest,
      files: [{ ...validFile, license: 'CC-BY', credit: 'Jane Doe' }],
    })
    expect(ok.ok).toBe(true)
    expect(licenseRequiresCredit('CC-BY')).toBe(true)
    expect(licenseRequiresCredit('CC0')).toBe(false)
  })

  it('rejects bad ids, bad hashes, duplicates and traversal', () => {
    expect(validatePackManifest({ ...validManifest, id: 'Bad Id' }).ok).toBe(false)
    expect(
      validatePackManifest({ ...validManifest, files: [{ ...validFile, sha256: 'xyz' }] }).ok,
    ).toBe(false)
    expect(validatePackManifest({ ...validManifest, files: [validFile, validFile] }).ok).toBe(false)
    expect(
      validatePackManifest({
        ...validManifest,
        files: [{ ...validFile, path: '../escape.ogg' }],
      }).ok,
    ).toBe(false)
  })

  it('enforces the 8 MB pack budget (AMB-1904 rule 1)', () => {
    const res = validatePackManifest({
      ...validManifest,
      files: [
        { ...validFile, path: 'a.ogg', bytes: PACK_MAX_BYTES },
        { ...validFile, path: 'b.ogg', bytes: 1 },
      ],
    })
    expect(res.ok).toBe(false)
  })
})

describe('verifyPackFile', () => {
  it('verifies SHA-256 contents (AMB-102 rule 2)', async () => {
    const data = new TextEncoder().encode('hello pack')
    const digest = await crypto.subtle.digest('SHA-256', data.slice().buffer as ArrayBuffer)
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
    await expect(verifyPackFile(data, hex)).resolves.toBe(true)
    await expect(verifyPackFile(data, 'b'.repeat(64))).resolves.toBe(false)
  })
})

describe('install records and storage summary', () => {
  it('builds an install record and a per-pack breakdown (AMB-102 rule 6)', () => {
    const rec = installRecordFor(validManifest as never, '2026-11-29T00:00:00Z', false)
    expect(rec).toMatchObject({
      id: 'rain-studio',
      version: 1,
      bytes: 120_000,
      licenses: ['CC0'],
      imported: false,
    })
    const summary = packStorageSummary([rec, { ...rec, id: 'cafe', bytes: 50_000 }])
    expect(summary.totalBytes).toBe(170_000)
    expect(summary.packs).toEqual([
      { id: 'rain-studio', bytes: 120_000 },
      { id: 'cafe', bytes: 50_000 },
    ])
  })
})

describe('pack removal fallback', () => {
  const state = {
    masterVolume: 0.5,
    duckingEnabled: true,
    channels: [
      {
        sound: 'rain_ambience',
        volume: 0.6,
        on: true,
        source: { kind: 'pack' as const, packId: 'rain-studio', path: 'rain/loop.ogg' },
      },
      { sound: 'pink_noise', volume: 0.4, on: true },
      {
        sound: 'unknown-pack-only',
        volume: 0.3,
        on: true,
        source: { kind: 'pack' as const, packId: 'rain-studio', path: 'x.ogg' },
      },
    ],
  }

  it('returns channels to the synthesized equivalent with a note (AMB-102 rule 4)', () => {
    const res = fallbackMixerForPackRemoval(state, 'rain-studio')
    expect(res.replacedSounds).toEqual(['rain_ambience', 'unknown-pack-only'])
    const rain = res.channels.find((c) => c.sound === 'rain_ambience')!
    expect(rain).toMatchObject({ volume: 0.6, on: true })
    expect('source' in rain).toBe(false)
  })

  it('switches off channels with no synthesized equivalent instead of silent-on', () => {
    const res = fallbackMixerForPackRemoval(state, 'rain-studio')
    const orphan = res.channels.find((c) => c.sound === 'unknown-pack-only')!
    expect(orphan.on).toBe(false)
  })

  it('leaves channels from other packs and synth channels untouched', () => {
    const res = fallbackMixerForPackRemoval(state, 'other-pack')
    expect(res.replacedSounds).toEqual([])
    expect(res.channels).toHaveLength(3)
  })

  it('lists pack requirements for shared scenes (AMB-102 rule 5)', () => {
    expect(mixerPackRequirements(state.channels)).toEqual(['rain-studio'])
    expect(mixerPackRequirements([{ sound: 'rain_ambience', volume: 1, on: true }])).toEqual([])
  })
})
