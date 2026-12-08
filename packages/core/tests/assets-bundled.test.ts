import { describe, expect, it } from 'vitest'
import {
  collapseByFolder,
  creditGroups,
  isAssetFile,
  licenceAllowed,
  licenceInfo,
  needsAttribution,
  validAssetPath,
  verifyBundledAssets,
  type BundledAsset,
} from '../src/assets/bundled'

const row = (over: Partial<BundledAsset> = {}): BundledAsset => ({
  path: 'apps/web/public/icon.svg',
  hash: 'aa',
  kind: 'icon',
  licence: 'original',
  author: 'Learning Hub project',
  source: 'commit 8373bef47',
  addedAt: '2026-11-06',
  ...over,
})

const kinds = (rows: BundledAsset[], files: { path: string; hash: string }[]) =>
  verifyBundledAssets(rows, files).errors.map((e) => `${e.kind}:${e.path}`)

describe('verifyBundledAssets', () => {
  it('passes when every file has one matching, allowed row', () => {
    const result = verifyBundledAssets([row()], [{ path: row().path, hash: 'aa' }])
    expect(result).toEqual({ ok: true, errors: [] })
  })

  it('names a shipped file with no row (rule 1, 3)', () => {
    expect(kinds([], [{ path: 'apps/web/public/new.png', hash: 'bb' }])).toEqual([
      'missing-row:apps/web/public/new.png',
    ])
  })

  it('names a changed file by hash (rule 3)', () => {
    expect(kinds([row()], [{ path: row().path, hash: 'zz' }])).toEqual([
      'hash-mismatch:apps/web/public/icon.svg',
    ])
  })

  it('names a row whose file is gone (rule 7)', () => {
    expect(kinds([row()], [])).toEqual(['row-without-file:apps/web/public/icon.svg'])
  })

  it('refuses a licence off the list even when credited (rule 4)', () => {
    const bad = row({ licence: 'CC-BY-NC-4.0' })
    expect(kinds([bad], [{ path: bad.path, hash: 'aa' }])).toEqual([
      'licence-not-allowed:apps/web/public/icon.svg',
    ])
  })

  it('keeps font licences apart from image licences', () => {
    expect(licenceAllowed('font', 'OFL-1.1')).toBe(true)
    expect(licenceAllowed('image', 'OFL-1.1')).toBe(false)
    expect(licenceAllowed('font', 'CC-BY-4.0')).toBe(false)
    expect(licenceAllowed('icon', 'CC-BY-SA-4.0')).toBe(true)
  })

  it('requires the attribution text for CC BY and CC BY-SA', () => {
    const by = row({ licence: 'CC-BY-4.0' })
    expect(kinds([by], [{ path: by.path, hash: 'aa' }])).toEqual([
      'attribution-missing:apps/web/public/icon.svg',
    ])
    const ok = row({ licence: 'CC-BY-SA-4.0', attribution: 'Photo by A. Writer' })
    expect(verifyBundledAssets([ok], [{ path: ok.path, hash: 'aa' }]).ok).toBe(true)
    expect(needsAttribution('CC0-1.0')).toBe(false)
  })

  it('flags an incomplete row and a bad date', () => {
    const bad = row({ author: '  ', addedAt: '2026-13-40' })
    expect(kinds([bad], [{ path: bad.path, hash: 'aa' }])).toEqual([
      'bad-date:apps/web/public/icon.svg',
      'incomplete-row:apps/web/public/icon.svg',
    ])
  })

  it('rejects a calendar date that does not exist', () => {
    const bad = row({ addedAt: '2026-02-30' })
    expect(kinds([bad], [{ path: bad.path, hash: 'aa' }])).toEqual([
      'bad-date:apps/web/public/icon.svg',
    ])
  })

  it('reports a duplicate row once and checks the first', () => {
    const files = [{ path: row().path, hash: 'aa' }]
    expect(kinds([row(), row({ licence: 'CC0-1.0' })], files)).toEqual([
      'duplicate-row:apps/web/public/icon.svg',
    ])
  })

  it('keeps manifest paths inside the repository', () => {
    for (const bad of [
      '../x.png',
      '/etc/x.png',
      'a\\b.png',
      'C:/x.png',
      'a//b.png',
      './a.png',
      '',
    ]) {
      expect(validAssetPath(bad)).toBe(false)
    }
    expect(validAssetPath('apps/web/public/icon.svg')).toBe(true)
    const escaping = row({ path: '../outside.png' })
    expect(kinds([escaping], [{ path: escaping.path, hash: 'aa' }])).toContain(
      'bad-path:../outside.png',
    )
  })

  it('needs a credited parent and a transformation for a derived asset (rule 5)', () => {
    const parent = row({ path: 'a/parent.svg', hash: 'p1' })
    const child = row({
      path: 'a/child.png',
      hash: 'c1',
      derivedFrom: 'p1',
      transformation: 'Rasterised at 512 px',
    })
    const files = [
      { path: 'a/parent.svg', hash: 'p1' },
      { path: 'a/child.png', hash: 'c1' },
    ]
    expect(verifyBundledAssets([parent, child], files).ok).toBe(true)
    expect(kinds([child], [files[1]!])).toEqual(['derived-parent-missing:a/child.png'])
    expect(kinds([parent, { ...child, transformation: ' ' }], files)).toEqual([
      'derived-without-transformation:a/child.png',
    ])
    expect(kinds([parent, { ...child, derivedFrom: 'c1' }], files)).toEqual([
      'derived-from-self:a/child.png',
    ])
  })

  it('prints the same report for the same input in any order', () => {
    const files = [
      { path: 'z.png', hash: '1' },
      { path: 'a.png', hash: '2' },
    ]
    expect(kinds([], files)).toEqual(kinds([], [...files].reverse()))
    expect(kinds([], files)).toEqual(['missing-row:a.png', 'missing-row:z.png'])
  })
})

describe('what counts as a shipped asset', () => {
  it('takes media and fonts, not code or data', () => {
    for (const ok of ['a.PNG', 'a.svg', 'a.woff2', 'a.opus', 'dir/a.icns'])
      expect(isAssetFile(ok)).toBe(true)
    for (const no of ['a.ts', 'a.json', 'a.html', 'Makefile', 'a.webmanifest', 'a.js'])
      expect(isAssetFile(no)).toBe(false)
  })
})

describe('creditGroups', () => {
  it('lists attribution licences first, then by licence name', () => {
    const rows = [
      row({ path: 'b.png', licence: 'original' }),
      row({ path: 'a.png', licence: 'CC-BY-4.0', attribution: 'x' }),
      row({ path: 'c.png', licence: 'CC0-1.0' }),
      row({ path: 'a2.png', licence: 'original' }),
    ]
    const groups = creditGroups(rows)
    expect(groups.map((g) => g.licence)).toEqual(['CC-BY-4.0', 'CC0-1.0', 'original'])
    expect(groups[0]!.attributionRequired).toBe(true)
    expect(groups[2]!.rows.map((r) => r.path)).toEqual(['a2.png', 'b.png'])
  })

  it('shows an unknown licence as written, without a link', () => {
    expect(licenceInfo('Weird-1.0')).toEqual({ name: 'Weird-1.0', url: null })
    expect(licenceInfo('CC-BY-4.0').url).toContain('creativecommons.org')
    expect(licenceInfo('original').url).toBeNull()
  })
})

describe('collapseByFolder', () => {
  const at = (path: string, over: Partial<BundledAsset> = {}) => row({ path, hash: path, ...over })

  it('turns a tree of one source into one credit at its asset root', () => {
    const rows = [
      at('res/mipmap-hdpi/a.png'),
      at('res/mipmap-hdpi/b.png'),
      at('res/mipmap-mdpi/a.png'),
      at('res/mipmap-mdpi/b.png'),
      at('res/mipmap-xhdpi/a.png'),
    ]
    expect(collapseByFolder(rows)).toEqual([
      { folder: 'res', count: 5, row: rows[0], sources: [{ source: 'commit 8373bef47' }] },
    ])
  })

  it('folds a folder whose files were generated differently, and keeps both provenances', () => {
    const rows = [
      at('res/mipmap/a.png'),
      at('res/mipmap/b.png'),
      at('res/mipmap/c.png'),
      at('res/mipmap/monochrome.png', { source: 'Generated from icon.svg' }),
    ]
    const out = collapseByFolder(rows)
    // One row for the folder, not four paths: a differing source is a second provenance line, not a
    // reason to list the folder file by file. The row is `res/mipmap`, the folder the files sit in,
    // because `res` holds that one subfolder and nothing else, so it is a wrapper (#4221).
    expect(out.map((o) => [o.folder, o.count])).toEqual([['res/mipmap', 4]])
    expect(out[0]!.sources).toEqual([
      { source: 'commit 8373bef47' },
      { source: 'Generated from icon.svg' },
    ])
  })

  it('keeps a distinct origin commit apart from a plain source line', () => {
    const rows = [
      at('res/a.png', { originCommit: 'e6ce2d65e' }),
      at('res/b.png'),
      at('res/c.png'),
      at('res/d.png'),
    ]
    expect(collapseByFolder(rows)[0]!.sources).toEqual([
      { source: 'commit 8373bef47', originCommit: 'e6ce2d65e' },
      { source: 'commit 8373bef47' },
    ])
  })

  it('collapses a uniform branch and keeps a differing neighbour line by line', () => {
    const uniform = [1, 2, 3, 4].map((n) => at(`pack/a/${n}.png`))
    const odd = at('pack/b/1.png', { author: 'Someone Else' })
    const out = collapseByFolder([...uniform, odd])
    expect(out.map((o) => [o.folder, o.count])).toEqual([
      ['pack/a', 4],
      ['pack/b/1.png', 1],
    ])
  })

  it('folds at the folder holding the set, not at a wrapper above it (#4221)', () => {
    // One density directory under one root: `res` has a single subfolder, so the row is the folder
    // the files are actually in rather than the root above it.
    const rows = [1, 2, 3, 4].map((n) => at(`res/mipmap-hdpi/${n}.png`))
    expect(collapseByFolder(rows).map((o) => [o.folder, o.count])).toEqual([
      ['res/mipmap-hdpi', 4],
    ])
  })

  it('will not fold a folder above the ceiling, and folds it once the band allows (#4221)', () => {
    const rows = [
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => at(`pack/a/${n}.png`)),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => at(`pack/b/${n}.png`)),
    ]
    // 21 files: above the default ceiling of 20, so the shallow folder falls through and each
    // density directory is its own row.
    expect(collapseByFolder(rows).map((o) => [o.folder, o.count])).toEqual([
      ['pack/a', 10],
      ['pack/b', 11],
    ])
    // The same tree inside a wider band is one row for the set, which is the rule the ceiling
    // bounds rather than replaces.
    expect(collapseByFolder(rows, 4, 30).map((o) => [o.folder, o.count])).toEqual([['pack', 21]])
  })

  it('keeps every line when the folder is small', () => {
    expect(collapseByFolder([at('d/1.png'), at('d/2.png')]).map((o) => o.folder)).toEqual([
      'd/1.png',
      'd/2.png',
    ])
  })

  it('lists a file at the top level as itself and handles an empty list', () => {
    expect(collapseByFolder([at('top.png')]).map((o) => o.folder)).toEqual(['top.png'])
    expect(collapseByFolder([])).toEqual([])
  })
})
