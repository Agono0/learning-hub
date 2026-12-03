/** The theme package and its version rules (MKT-700, MKT-701). */
import { describe, expect, it } from 'vitest'
import {
  ASSET_MAX_BYTES,
  PACKAGE_MAX_BYTES,
  checkVersionBump,
  hasExecutableContent,
  inBrowse,
  installRefusal,
  installTarget,
  isPrerelease,
  isSemver,
  rtlNote,
  validatePackage,
  type ThemeManifest,
} from '../src/online/theme-package'

const manifest: ThemeManifest = {
  id: 'calm-exams',
  name: 'Calm for exams',
  version: '1.2.0',
  author: 'Ahmed',
  license: 'CC-BY-4.0',
  paletteBase: 'oklch(0.62 0.11 265)',
  tokenFamilies: ['surface', 'text'],
  rtl: true,
  files: [
    { path: 'manifest.json', bytes: 900, sha256: 'aaa' },
    { path: 'tokens.json', bytes: 4_000, sha256: 'bbb' },
    { path: 'assets/preview.png', bytes: 120_000, sha256: 'ccc', type: 'image/png' },
  ],
}

const tokens = { '--hub-bg': '#fff', '--hub-panel': '#111' }

describe('version strings', () => {
  it('accepts semantic versions and refuses build metadata', () => {
    expect(isSemver('1.2.3')).toBe(true)
    expect(isSemver('1.2.3-rc.1')).toBe(true)
    expect(isSemver('1.2.3+build')).toBe(false)
    expect(isSemver('1.2')).toBe(false)
  })

  it('recognises a pre-release and keeps it out of browse', () => {
    expect(isPrerelease('2.0.0-beta.1')).toBe(true)
    expect(inBrowse('2.0.0-beta.1')).toBe(false)
    expect(inBrowse('2.0.0')).toBe(true)
  })
})

describe('package validation', () => {
  it('passes a well formed package', () => {
    expect(validatePackage({ manifest, tokens })).toEqual([])
  })

  it('names an unknown token property', () => {
    const problems = validatePackage({ manifest, tokens: { ...tokens, '--made-up': '1' } })
    expect(problems).toEqual([{ kind: 'unknown_token', name: '--made-up' }])
  })

  it('refuses a missing required file', () => {
    const problems = validatePackage({
      manifest: {
        ...manifest,
        files: manifest.files.filter((file) => file.path !== 'tokens.json'),
      },
      tokens,
    })
    expect(problems).toContainEqual({ kind: 'missing_file', path: 'tokens.json' })
  })

  it('enforces the per asset cap and the asset type', () => {
    const problems = validatePackage({
      manifest: {
        ...manifest,
        files: [
          ...manifest.files.filter((file) => !file.path.startsWith('assets/')),
          { path: 'assets/big.png', bytes: ASSET_MAX_BYTES + 1, sha256: 'd', type: 'image/png' },
          { path: 'assets/anim.gif', bytes: 1_000, sha256: 'e', type: 'image/gif' },
        ],
      },
      tokens,
    })
    expect(problems).toContainEqual({
      kind: 'asset_too_large',
      path: 'assets/big.png',
      bytes: ASSET_MAX_BYTES + 1,
    })
    expect(problems).toContainEqual({ kind: 'asset_type', path: 'assets/anim.gif' })
  })

  it('enforces the package cap', () => {
    const problems = validatePackage({
      manifest: {
        ...manifest,
        files: [{ path: 'tokens.json', bytes: PACKAGE_MAX_BYTES + 1, sha256: 'x' }],
      },
      tokens,
    })
    expect(problems).toContainEqual({ kind: 'package_too_large', bytes: PACKAGE_MAX_BYTES + 1 })
  })

  it('refuses a hash mismatch and names the file', () => {
    const problems = validatePackage({
      manifest,
      tokens,
      receivedHashes: { 'tokens.json': 'zzz' },
    })
    expect(problems).toEqual([{ kind: 'hash_mismatch', path: 'tokens.json' }])
    expect(installRefusal(problems)).toEqual({ kind: 'hash_mismatch', path: 'tokens.json' })
  })

  it('refuses executable content anywhere in the package', () => {
    const problems = validatePackage({
      manifest,
      tokens,
      contents: { 'tokens.json': '{"--hub-bg":"url(javascript:alert(1))"}' },
    })
    expect(problems).toContainEqual({ kind: 'executable_content', path: 'tokens.json' })
  })

  it('catches a script tag, an inline handler and a remote url', () => {
    expect(hasExecutableContent('<script>alert(1)</script>')).toBe(true)
    expect(hasExecutableContent('<div onclick="x()">')).toBe(true)
    expect(hasExecutableContent('background: url(https://evil.test/a.png)')).toBe(true)
    expect(hasExecutableContent('{"--hub-bg":"#fff"}')).toBe(false)
  })

  it('refuses a version that is not semantic', () => {
    expect(validatePackage({ manifest: { ...manifest, version: 'v1' }, tokens })).toContainEqual({
      kind: 'bad_version',
      version: 'v1',
    })
  })

  it('installs a theme without an RTL variant and marks it', () => {
    expect(rtlNote({ ...manifest, rtl: false })).toBe('not_rtl_tuned')
    expect(rtlNote(manifest)).toBe('rtl_tuned')
  })
})

describe('version bumps', () => {
  const base = {
    previousTokens: { '--hub-bg': '#fff', '--hub-panel': '#111' },
    previousPaletteBase: 'oklch(0.62 0.11 265)',
    nextPaletteBase: 'oklch(0.62 0.11 265)',
  }

  it('accepts a patch that only fixes a value', () => {
    const check = checkVersionBump({
      ...base,
      claimed: 'patch',
      nextTokens: { '--hub-bg': '#fefefe', '--hub-panel': '#111' },
    })
    expect(check).toEqual({ ok: true, required: 'patch', removed: [], added: [] })
  })

  it('requires a minor when a token is added', () => {
    const check = checkVersionBump({
      ...base,
      claimed: 'patch',
      nextTokens: { ...base.previousTokens, '--hub-border-strong': '#08f' },
    })
    expect(check.required).toBe('minor')
    expect(check.ok).toBe(false)
    expect(check.added).toEqual(['--hub-border-strong'])
  })

  it('requires a major when a token is removed and names it', () => {
    const check = checkVersionBump({
      ...base,
      claimed: 'minor',
      nextTokens: { '--hub-bg': '#fff' },
    })
    expect(check.ok).toBe(false)
    expect(check.required).toBe('major')
    expect(check.removed).toEqual(['--hub-panel'])
  })

  it('requires a major when the palette base changes', () => {
    const check = checkVersionBump({
      ...base,
      nextPaletteBase: 'oklch(0.55 0.14 30)',
      claimed: 'minor',
      nextTokens: base.previousTokens,
    })
    expect(check.required).toBe('major')
  })

  it('accepts a bump larger than the diff needs', () => {
    const check = checkVersionBump({ ...base, claimed: 'major', nextTokens: base.previousTokens })
    expect(check.ok).toBe(true)
    expect(check.required).toBe('patch')
  })
})

describe('install target', () => {
  it('replaces within the same major and sits beside a new one', () => {
    expect(installTarget(null, '1.0.0')).toBe('replace')
    expect(installTarget('1.0.0', '1.4.2')).toBe('replace')
    expect(installTarget('1.4.2', '2.0.0')).toBe('side_by_side')
  })
})
