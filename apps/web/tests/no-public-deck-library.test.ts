/**
 * Spec 10.102 (NDL-001, NDL-002): decks travel by link or channel, and the product has no surface
 * that lists, ranks or searches decks across accounts. The absence is the contract, so this test
 * pins it where a directory would actually appear: in the deck and sharing trees. The design
 * marketplace is deliberately out of scope here, because 10.102 says that refusal is the
 * marketplace's own affair; this file speaks only for decks.
 */
import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ar, en } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'

const WEB = join(__dirname, '..')

/** The trees a deck directory would have to live in. */
const DECK_TREES = [
  join(WEB, 'src', 'server', 'handlers', 'decks'),
  join(WEB, 'src', 'server', 'handlers', 'channels'),
  join(WEB, 'src', 'server', 'handlers', 'share-channels'),
  join(WEB, 'app', 'api', 'decks'),
  join(WEB, 'app', 'api', 'channels'),
  join(WEB, 'app', 'api', 'share-channels'),
]

/** Anything a browsing surface would have to be called. */
const DIRECTORY_WORDS = /(^|[/-])(library|browse|explore|discover|directory|marketplace)([/-]|$)/i

/**
 * The one deck directory that exists today, and it predates this spec: the community deck and course
 * library proxy from the online lane. 10.102 refuses a platform-wide deck directory, so this is a
 * live conflict rather than a blessed exception. It is pinned here so removing it, or adding a
 * second one, is a reviewed change instead of quiet drift.
 */
const KNOWN_DIRECTORIES = [
  'src/server/handlers/online/library/route.ts',
  'app/api/online/library/route.ts',
]

function walk(dir: string): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...walk(full))
    else if (full.endsWith('.ts') || full.endsWith('.tsx')) out.push(full)
  }
  return out
}

const rel = (file: string) => relative(WEB, file).split('\\').join('/')

describe('no public deck library', () => {
  it('has no directory-shaped route anywhere in the deck and sharing trees', () => {
    const offenders = DECK_TREES.flatMap(walk)
      .map(rel)
      .filter((path) => DIRECTORY_WORDS.test(path))
    expect(offenders).toEqual([])
  })

  it('keeps the known community directory pinned, so removing or adding one is reviewed', () => {
    const found = [
      ...walk(join(WEB, 'src', 'server', 'handlers', 'online')),
      ...walk(join(WEB, 'app', 'api', 'online')),
    ]
      .map(rel)
      .filter((path) => DIRECTORY_WORDS.test(path))
      .sort()
    expect(found).toEqual([...KNOWN_DIRECTORIES].sort())
  })

  it('keeps the deck list local: no remote fetch and no free-text search over decks', () => {
    const source = readFileSync(join(WEB, 'src', 'server', 'handlers', 'decks', 'route.ts'), 'utf8')
    expect(source).not.toMatch(/\bfetch\(/)
    // A timezone offset is fine; a query over deck names or contents is the thing being refused.
    expect(source).not.toMatch(/searchParams\.get\(\s*['"](q|query|search|title)['"]/)
    // The rows come from the local stats repo, which is the one query the app already owns.
    expect(source).toContain('getDeckSummaries')
  })

  it('says the reach in plain words on the publish sheet, in both languages', () => {
    expect(en['l6.share.linkOnly']).toMatch(/link/i)
    expect(en['l6.share.linkOnly']).toMatch(/no public library/i)
    // Arabic carries the same promise, not the English fallback.
    expect(ar['l6.share.linkOnly']).toMatch(/[\u0600-\u06FF]/)
    expect(ar['l6.share.linkOnly']).not.toBe(en['l6.share.linkOnly'])
    const wizard = readFileSync(join(WEB, 'src', 'components', 'share', 'ShareWizard.tsx'), 'utf8')
    expect(wizard).toContain("t('l6.share.linkOnly')")
  })
})
