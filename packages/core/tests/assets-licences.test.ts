import { describe, expect, it } from 'vitest'
import {
  claimedEntryCount,
  isPermissive,
  licenceTokens,
  lockEntryCount,
  noticeDrift,
  packageNameFromKey,
  parseNoticeTable,
  renderNoticeTable,
  requiredNotices,
  rewriteNotices,
  type LockEntry,
  type NoticeRow,
} from '../src/assets/licences'

const lock: Record<string, LockEntry> = {
  '': { version: '1.0.0' },
  'apps/web': { version: '0.1.0' },
  'node_modules/@learning-hub/core': { link: true },
  'node_modules/left-pad': { version: '1.0.0', license: 'MIT' },
  'node_modules/dual': { version: '2.0.0', license: '(MIT OR CC0-1.0)' },
  'node_modules/axe-core': { version: '4.14.1', license: 'MPL-2.0', dev: true },
  'node_modules/@gsap/react': {
    version: '2.1.2',
    license: 'SEE LICENSE AT https://gsap.com/standard-license',
  },
  'node_modules/a/node_modules/axe-core': { version: '4.10.0', license: 'MPL-2.0', dev: true },
  'node_modules/nolicence': { version: '0.0.1' },
  'node_modules/mixed': { version: '3.0.0', license: 'Apache-2.0 AND LGPL-3.0-or-later' },
}

describe('isPermissive', () => {
  it('accepts a single permissive licence and a dual grant of permissive ones', () => {
    for (const ok of ['MIT', 'Apache-2.0', '(MIT OR CC0-1.0)', 'MIT OR Apache-2.0', 'ISC', '0BSD'])
      expect(isPermissive(ok)).toBe(true)
  })

  it('refuses copyleft, notice, free-text and missing licences', () => {
    for (const no of [
      'MPL-2.0',
      'LGPL-3.0-or-later',
      'Apache-2.0 AND LGPL-3.0-or-later',
      '(AFL-2.1 OR BSD-3-Clause)',
      'CC-BY-4.0',
      'Python-2.0',
      "Standard 'no charge' license: https://gsap.com/standard-license.",
      '',
      '   ',
    ])
      expect(isPermissive(no)).toBe(false)
    expect(isPermissive(undefined)).toBe(false)
  })

  it('splits an expression into tokens without the operators', () => {
    expect(licenceTokens('(MIT OR Apache-2.0) AND ISC')).toEqual(['MIT', 'Apache-2.0', 'ISC'])
  })
})

describe('requiredNotices', () => {
  const rows = requiredNotices(lock)

  it('keeps only non-permissive installed packages, sorted', () => {
    expect(rows.map((r) => `${r.name}@${r.version}`)).toEqual([
      '@gsap/react@2.1.2',
      'axe-core@4.10.0',
      'axe-core@4.14.1',
      'mixed@3.0.0',
      'nolicence@0.0.1',
    ])
  })

  it('skips the root, workspace folders and links', () => {
    expect(rows.some((r) => r.name === 'apps/web' || r.name.includes('learning-hub'))).toBe(false)
  })

  it('reads the scope from the dev flag and names a missing licence', () => {
    expect(rows.find((r) => r.name === 'axe-core' && r.version === '4.14.1')!.scope).toBe('dev')
    expect(rows.find((r) => r.name === '@gsap/react')!.scope).toBe('prod')
    expect(rows.find((r) => r.name === 'nolicence')!.licence).toBe('UNKNOWN')
  })

  it('reads a nested package name from its last node_modules segment', () => {
    expect(packageNameFromKey('node_modules/a/node_modules/@s/x')).toBe('@s/x')
    expect(packageNameFromKey('')).toBeNull()
    expect(packageNameFromKey('apps/web')).toBeNull()
  })

  it('counts every entry but the root', () => {
    expect(lockEntryCount(lock)).toBe(9)
  })
})

describe('the notices table', () => {
  const required: NoticeRow[] = [
    {
      name: '@gsap/react',
      version: '2.1.2',
      licence: 'SEE LICENSE AT https://gsap.com/standard-license',
      scope: 'prod',
    },
    { name: 'axe-core', version: '4.14.1', licence: 'MPL-2.0', scope: 'dev' },
  ]
  const doc = [
    '# Third-party notices',
    '',
    'Scope: lockfile (lockfileVersion 3,',
    '878 package entries). Generated.',
    '',
    renderNoticeTable(required),
    '',
    '## What each of these means',
    '',
    '| not part of the table |',
  ].join('\n')

  it('renders aligned columns and parses back to the same rows', () => {
    const table = renderNoticeTable(required)
    const widths = new Set(table.split('\n').map((line) => line.length))
    expect(widths.size).toBe(1)
    expect(parseNoticeTable(table)).toEqual(required)
  })

  it('reads the scope line count, with or without a thousands comma', () => {
    expect(claimedEntryCount(doc)).toBe(878)
    expect(claimedEntryCount('1,204 package entries')).toBe(1204)
    expect(claimedEntryCount('no count')).toBeNull()
  })

  it('agrees with itself', () => {
    expect(noticeDrift(required, parseNoticeTable(doc), { lock: 878, claimed: 878 })).toEqual([])
  })

  it('names a missing row, an extra row, a version, licence and scope change and a stale count', () => {
    const listed: NoticeRow[] = [
      { name: 'axe-core', version: '4.10.0', licence: 'MPL-2.0', scope: 'dev' },
      { name: 'gone', version: '1.0.0', licence: 'MPL-2.0', scope: 'dev' },
    ]
    const kinds = noticeDrift(required, listed, { lock: 888, claimed: 878 }).map(
      (d) => `${d.kind}:${d.name}`,
    )
    expect(kinds).toEqual([
      'missing-row:@gsap/react',
      'version-changed:axe-core',
      'extra-row:gone',
      'count-changed:scope line',
    ])
    const licence = noticeDrift(required, [
      required[0]!,
      { ...required[1]!, licence: 'MPL-1.1', scope: 'prod' },
    ])
    expect(licence.map((d) => d.kind)).toEqual(['licence-changed', 'scope-changed'])
  })

  it('treats a missing count line as drift', () => {
    const drift = noticeDrift(required, required, { lock: 5, claimed: null })
    expect(drift).toEqual([
      { kind: 'count-changed', name: 'scope line', expected: '5', found: 'missing' },
    ])
  })

  it('rewrites the table and the count and keeps the prose byte for byte', () => {
    const next = rewriteNotices(
      doc,
      [...required, { name: 'web-push', version: '4.0.0', licence: 'MPL-2.0', scope: 'prod' }],
      888,
    )!
    expect(next).toContain('888 package entries')
    expect(next).toContain('`web-push`')
    expect(next).toContain('## What each of these means')
    expect(next).toContain('| not part of the table |')
    expect(next.startsWith('# Third-party notices\n\nScope: lockfile')).toBe(true)
    expect(parseNoticeTable(next)).toHaveLength(3)
    // Idempotent: rewriting again from the same inputs changes nothing.
    expect(rewriteNotices(next, parseNoticeTable(next), 888)).toBe(next)
  })

  it('returns null when there is no table to replace', () => {
    expect(rewriteNotices('no table here', required, 1)).toBeNull()
  })
})
