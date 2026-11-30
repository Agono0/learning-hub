import { describe, expect, it } from 'vitest'
import {
  SWITCHER_RECENT_MAX,
  cleanTitle,
  parseRecents,
  parseSwitcherQuery,
  pruneRecents,
  pushRecent,
  rankSwitcher,
  type SwitcherItem,
} from '../src/commands/switcher'

const items: SwitcherItem[] = [
  { id: 'page:1', kind: 'page', title: 'Linear algebra', updatedAt: 100, aliases: ['LA'] },
  {
    id: 'page:2',
    kind: 'page',
    title: 'Algebra homework',
    updatedAt: 300,
    path: ['School', 'Math'],
  },
  { id: 'note:3', kind: 'note', title: 'Groceries', updatedAt: 200, pinned: true },
  { id: 'page:4', kind: 'daily', title: '2026-11-30', updatedAt: 400 },
]
const titles = (rows: ReturnType<typeof rankSwitcher>) =>
  rows.map((r) => (r.type === 'item' ? r.item.title : `+${r.title}`))

describe('pushRecent / pruneRecents / parseRecents', () => {
  it('moves to front, dedupes and caps', () => {
    expect(pushRecent(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c'])
    const big = Array.from({ length: 40 }, (_, i) => `x${i}`)
    expect(pushRecent(big, 'new')).toHaveLength(SWITCHER_RECENT_MAX)
  })
  it('prunes dead ids', () => {
    expect(pruneRecents(['a', 'b'], new Set(['b']))).toEqual(['b'])
  })
  it('parses defensively', () => {
    expect(parseRecents('["a",3,"b"]')).toEqual(['a', 'b'])
    expect(parseRecents('{"x":1}')).toEqual([])
    expect(parseRecents('garbage')).toEqual([])
    expect(parseRecents(null)).toEqual([])
  })
})

describe('cleanTitle', () => {
  it('collapses whitespace', () => {
    expect(cleanTitle('  a   b \n c ')).toBe('a b c')
  })
})

describe('rankSwitcher with an empty query', () => {
  it('lists recents first, then pinned, then newest', () => {
    const rows = rankSwitcher(items, '', { recents: ['page:1'] })
    expect(titles(rows)).toEqual(['Linear algebra', 'Groceries', '2026-11-30', 'Algebra homework'])
    expect(rows[0]).toMatchObject({ recent: true })
  })
  it('never offers create and honours the cap', () => {
    expect(rankSwitcher(items, '', { emptyLimit: 2 })).toHaveLength(2)
  })
  it('skips recents whose items vanished', () => {
    expect(titles(rankSwitcher(items, '', { recents: ['gone'] }))).toHaveLength(4)
  })
})

describe('rankSwitcher with a query', () => {
  it('prefers title matches and offers create when nothing is exact', () => {
    expect(titles(rankSwitcher(items, 'algebra'))).toEqual([
      'Algebra homework',
      'Linear algebra',
      '+algebra',
    ])
  })
  it('matches aliases and reports them', () => {
    const rows = rankSwitcher(items, 'LA')
    const hit = rows.find((r) => r.type === 'item' && r.item.id === 'page:1')
    expect(hit).toMatchObject({ field: 'alias', alias: 'LA' })
  })
  it('matches path text with a penalty', () => {
    const rows = rankSwitcher(items, 'school')
    expect(rows[0]).toMatchObject({ field: 'path' })
  })
  it('boosts exact titles and suppresses create', () => {
    const rows = rankSwitcher(items, 'groceries')
    expect(titles(rows)).toEqual(['Groceries'])
  })
  it('lets recency break near ties', () => {
    const two: SwitcherItem[] = [
      { id: 'a', kind: 'page', title: 'Notes alpha', updatedAt: 1 },
      { id: 'b', kind: 'page', title: 'Notes alpha', updatedAt: 9 },
    ]
    expect(rankSwitcher(two, 'notes alpha', { recents: ['a'] })[0]).toMatchObject({
      item: { id: 'a' },
    })
  })
  it('can disable create and apply limit', () => {
    expect(titles(rankSwitcher(items, 'zzz', { allowCreate: false }))).toEqual([])
    expect(rankSwitcher(items, 'a', { limit: 1, allowCreate: false })).toHaveLength(1)
  })
  it('is diacritic tolerant', () => {
    const rows = rankSwitcher([{ id: 'x', kind: 'note', title: 'Café plans' }], 'cafe plans')
    expect(titles(rows)).toEqual(['Café plans'])
  })
})

describe('kind prefixes', () => {
  it('parses prefixes case-insensitively', () => {
    expect(parseSwitcherQuery('D: stand up')).toEqual({ kind: 'daily', query: 'stand up' })
    expect(parseSwitcherQuery('page:  x')).toEqual({ kind: 'page', query: 'x' })
    expect(parseSwitcherQuery('n:')).toEqual({ kind: 'note', query: '' })
    expect(parseSwitcherQuery('plan: later')).toEqual({ kind: null, query: 'plan: later' })
    expect(parseSwitcherQuery('  hello  world ')).toEqual({ kind: null, query: 'hello world' })
  })
  it('narrows ranking to the kind and never offers create for an empty filtered query', () => {
    const rows = rankSwitcher(items, 'd:')
    expect(titles(rows)).toEqual(['2026-11-30'])
    expect(titles(rankSwitcher(items, 'n: gro', { allowCreate: false }))).toEqual(['Groceries'])
    expect(titles(rankSwitcher(items, 'p: zzz', { allowCreate: false }))).toEqual([])
  })
})

describe('scale', () => {
  it('ranks 5000 items quickly', () => {
    const many: SwitcherItem[] = Array.from({ length: 5000 }, (_, i) => ({
      id: `page:${i}`,
      kind: 'page' as const,
      title: `Lecture ${i} on topic ${i % 37}`,
      updatedAt: i,
    }))
    const t0 = performance.now()
    const rows = rankSwitcher(many, 'lec 42 top', { limit: 20 })
    expect(performance.now() - t0).toBeLessThan(1500)
    expect(rows.length).toBeGreaterThan(0)
  })
})
