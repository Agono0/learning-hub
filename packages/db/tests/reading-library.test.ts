import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, sources, type LearningHubDB } from '../src/index'
import { storeBookPages } from '../src/repos/reading-book'
import { listSourceLibrary, listSources } from '../src/repos/reading'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: ':memory:' })
  for (let i = 1; i <= 225; i++)
    db.insert(sources)
      .values({
        title: `Source ${i}`,
        content: 'not searched content',
        priority: 90,
        status: i % 2 ? 'queued' : 'reading',
        kind: 'article',
      })
      .run()
  db.insert(sources)
    .values({
      title: 'Rare 100%_literal\\title',
      content: 'other',
      priority: 1,
      status: 'done',
      kind: 'pdf',
    })
    .run()
})
describe('Reading library scoped pages', () => {
  it('retains legacy list shape and cap while filtering reaches low-priority rows', () => {
    expect(listSources({ db })).toHaveLength(200)
    const result = listSourceLibrary({ db, kind: 'pdf', status: 'done' })
    expect(result.sources).toHaveLength(1)
    expect(result.sources[0]?.title).toContain('Rare')
    expect(result.hasMore).toBe(false)
    expect(result.nextOffset).toBeNull()
  })
  it('orders equal priorities deterministically and pages through more than 200 rows', () => {
    const ids: number[] = []
    let offset = 0
    for (;;) {
      const page = listSourceLibrary({ db, kind: 'article', limit: 24, offset })
      ids.push(...page.sources.map((source) => source.id))
      if (page.nextOffset === null) break
      offset = page.nextOffset
    }
    expect(ids).toHaveLength(225)
    expect(new Set(ids).size).toBe(225)
    expect(ids).toEqual([...ids].sort((a, b) => b - a))
  })
  it('matches literal percent, underscore and backslash in title only', () => {
    for (const query of ['100%', '%_', '\\title'])
      expect(listSourceLibrary({ db, query }).sources).toHaveLength(1)
    expect(listSourceLibrary({ db, query: 'not searched content' }).sources).toEqual([])
  })
  it('combines kind/status/title before limits and handles empty tails', () => {
    const result = listSourceLibrary({ db, query: 'Source', status: 'reading', limit: 3 })
    expect(result.sources).toHaveLength(3)
    expect(result.sources.every((source) => source.status === 'reading')).toBe(true)
    expect(result.nextOffset).toBe(3)
    expect(listSourceLibrary({ db, offset: 99999 }).sources).toEqual([])
  })
  it('bounds raw repository limits and offsets without unbounded reads', () => {
    expect(listSourceLibrary({ db, limit: Infinity, offset: NaN }).sources).toHaveLength(24)
    expect(listSourceLibrary({ db, limit: 999999 }).sources).toHaveLength(100)
    expect(listSourceLibrary({ db, limit: -1, offset: -5 }).sources).toHaveLength(24)
  })
})

describe('Reading library page counts', () => {
  it('counts stored pages for fixed-layout books and reports zero for the rest, without reading image bytes', () => {
    const fixed = db
      .insert(sources)
      .values({ title: 'Fixed counted book', content: '', priority: 100, status: 'queued', kind: 'epub' })
      .returning()
      .get()
    storeBookPages(
      {
        sourceId: fixed.id,
        pages: [0, 1, 2].map((i) => ({
          href: `p${i}.xhtml`,
          mediaType: 'image/png',
          bytes: new Uint8Array([1, 2, 3]),
          textLayer: null,
        })),
      },
      { db },
    )
    const result = listSourceLibrary({ db, query: 'counted' })
    expect(result.sources).toHaveLength(1)
    expect(result.sources[0]).toMatchObject({ id: fixed.id, pageCount: 3 })
    const plain = listSourceLibrary({ db, query: 'Source 1', limit: 5 })
    expect(plain.sources.length).toBeGreaterThan(0)
    expect(plain.sources.every((row) => row.pageCount === 0)).toBe(true)
  })
  it('returns an empty page without a grouped read', () => {
    expect(listSourceLibrary({ db, query: 'no such title anywhere' }).sources).toEqual([])
  })
})
