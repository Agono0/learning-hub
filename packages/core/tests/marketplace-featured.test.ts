/** The featured manifest and its signature check (MKT-025). */
import { describe, expect, it } from 'vitest'
import {
  MANIFEST_MAX_AGE_MS,
  featuredRow,
  parseManifest,
  signedPayload,
  verifyManifest,
} from '../src/marketplace/featured'

const NOW = Date.parse('2026-12-01T00:00:00Z')

const raw = {
  version: 1,
  issuedAt: NOW - 3_600_000,
  keyId: 'app-key',
  signature: 'sig',
  featured: ['item-1', 'item-2'],
  collections: [
    { id: 'calm', title: 'Calm for exams', items: ['item-3'] },
    { id: 'empty', title: 'Nothing yet', items: [] },
  ],
}

const good = (payload: string, signature: string, keyId: string): boolean =>
  payload.includes('"keyId":"app-key"') && signature === 'sig' && keyId === 'app-key'

describe('parse', () => {
  it('accepts a well formed manifest', () => {
    const parsed = parseManifest(raw)
    expect(parsed.ok).toBe(true)
    if (parsed.ok) expect(parsed.manifest.collections).toHaveLength(2)
  })

  it('refuses a wrong version, a missing signature and a bad collection', () => {
    expect(parseManifest({ ...raw, version: 2 })).toEqual({ ok: false, reason: 'malformed' })
    expect(parseManifest({ ...raw, signature: '' })).toEqual({ ok: false, reason: 'malformed' })
    expect(parseManifest({ ...raw, collections: [{ id: 'x', title: 'y' }] })).toEqual({
      ok: false,
      reason: 'malformed',
    })
    expect(parseManifest(null)).toEqual({ ok: false, reason: 'malformed' })
  })

  it('signs the payload without the signature field', () => {
    const parsed = parseManifest(raw)
    if (!parsed.ok) throw new Error('expected a manifest')
    const payload = signedPayload(parsed.manifest)
    expect(payload.includes('"signature"')).toBe(false)
    expect(payload.includes('"featured"')).toBe(true)
  })
})

describe('verify', () => {
  const parsed = parseManifest(raw)
  if (!parsed.ok) throw new Error('expected a manifest')
  const manifest = parsed.manifest

  it('accepts a good signature inside the window', () => {
    expect(verifyManifest(manifest, good, NOW).ok).toBe(true)
  })

  it('refuses a bad signature', () => {
    expect(verifyManifest(manifest, () => false, NOW)).toEqual({
      ok: false,
      reason: 'bad_signature',
    })
  })

  it('refuses a stale manifest even with a good signature', () => {
    expect(verifyManifest(manifest, good, NOW + MANIFEST_MAX_AGE_MS + 1)).toEqual({
      ok: false,
      reason: 'stale',
    })
  })

  it('refuses an issue date in the future', () => {
    const future = { ...manifest, issuedAt: NOW + 10 * 60_000 }
    expect(verifyManifest(future, good, NOW)).toEqual({ ok: false, reason: 'bad_signature' })
  })
})

describe('featured row', () => {
  it('shows the row when the signature holds', () => {
    const parsed = parseManifest(raw)
    if (!parsed.ok) throw new Error('expected a manifest')
    const row = featuredRow(verifyManifest(parsed.manifest, good, NOW))
    expect(row.visible).toBe(true)
    expect(row.featured).toEqual(['item-1', 'item-2'])
    expect(row.collections.map((collection) => collection.id)).toEqual(['calm'])
  })

  it('falls back to no row at all when the signature fails', () => {
    expect(featuredRow({ ok: false, reason: 'bad_signature' })).toEqual({
      featured: [],
      collections: [],
      visible: false,
    })
  })

  it('hides an empty manifest rather than drawing an empty shelf', () => {
    const parsed = parseManifest({ ...raw, featured: [], collections: [] })
    if (!parsed.ok) throw new Error('expected a manifest')
    expect(featuredRow(parsed).visible).toBe(false)
  })
})
