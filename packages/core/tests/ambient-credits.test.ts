import { describe, expect, it } from 'vitest'
import {
  ALLOWED_LICENSES,
  creditsLocation,
  licenseAllowed,
  verifyCredits,
} from '../src/ambient/credits'
import type { AssetFile, CreditRow } from '../src/ambient/credits'

const files: AssetFile[] = [
  { path: 'textures/grain.webp', hash: 'h-grain' },
  { path: 'fonts/duo.woff2', hash: 'h-font' },
]

const rows: CreditRow[] = [
  {
    path: 'textures/grain.webp',
    hash: 'h-grain',
    license: 'CC0-1.0',
    author: 'Ahmed Mohamed',
    source: 'original scan',
    addedAt: '2026-11-01',
  },
  {
    path: 'fonts/duo.woff2',
    hash: 'h-font',
    license: 'CC-BY-4.0',
    author: 'Some Foundry',
    source: 'https://example.org/duo',
    addedAt: '2026-11-02',
  },
]

describe('original assets and the credits file (AMB-950)', () => {
  it('passes when every file has a matching row and an allowed license', () => {
    expect(verifyCredits(rows, files)).toEqual({ ok: true, errors: [] })
  })

  it('fails a file with no row', () => {
    const result = verifyCredits(rows, [...files, { path: 'textures/new.webp', hash: 'h-new' }])
    expect(result.ok).toBe(false)
    expect(result.errors).toEqual([{ kind: 'missing-row', path: 'textures/new.webp' }])
  })

  it('fails a hash mismatch', () => {
    const changed = files.map((f) =>
      f.path === 'textures/grain.webp' ? { ...f, hash: 'h-changed' } : f,
    )
    expect(verifyCredits(rows, changed).errors).toContainEqual({
      kind: 'hash-mismatch',
      path: 'textures/grain.webp',
    })
  })

  it('fails a license outside the allowlist even when credited', () => {
    expect(ALLOWED_LICENSES).toEqual([
      'CC0-1.0',
      'CC-BY-4.0',
      'CC-BY-SA-4.0',
      'public-domain',
      'original',
    ])
    expect(licenseAllowed('CC-BY-NC-4.0')).toBe(false)
    const bad = rows.map((r) =>
      r.path === 'fonts/duo.woff2' ? { ...r, license: 'CC-BY-NC-4.0' } : r,
    )
    expect(verifyCredits(bad, files).errors).toContainEqual({
      kind: 'license-not-allowed',
      path: 'fonts/duo.woff2',
    })
  })

  it('fails a row that points at a file that is gone', () => {
    const result = verifyCredits(rows, [files[0]])
    expect(result.errors).toContainEqual({ kind: 'row-without-file', path: 'fonts/duo.woff2' })
  })

  it('fails an incomplete row and a derived asset with no credited parent', () => {
    const incomplete = rows.map((r) => (r.path === 'fonts/duo.woff2' ? { ...r, author: ' ' } : r))
    expect(verifyCredits(incomplete, files).errors).toContainEqual({
      kind: 'incomplete-row',
      path: 'fonts/duo.woff2',
    })
    const derived: CreditRow[] = [
      ...rows,
      {
        path: 'textures/grain-small.webp',
        hash: 'h-small',
        license: 'original',
        author: 'Ahmed Mohamed',
        source: 'derived',
        addedAt: '2026-11-03',
        derivedFrom: 'h-missing',
        transformation: 'resized to 480 px',
      },
    ]
    const result = verifyCredits(derived, [
      ...files,
      { path: 'textures/grain-small.webp', hash: 'h-small' },
    ])
    expect(result.errors).toContainEqual({
      kind: 'derived-parent-missing',
      path: 'textures/grain-small.webp',
    })
    const good = derived.map((r) =>
      r.path === 'textures/grain-small.webp' ? { ...r, derivedFrom: 'h-grain' } : r,
    )
    expect(
      verifyCredits(good, [...files, { path: 'textures/grain-small.webp', hash: 'h-small' }]).ok,
    ).toBe(true)
  })

  it('is shipped in the app and reachable from Settings, About', () => {
    expect(creditsLocation()).toEqual({ settings: 'about', shipped: true })
  })
})
