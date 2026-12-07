import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, sources, type LearningHubDB } from '../src/index'
import { listSourceLibrary, listSources } from '../src/repos/reading'

/** The install's own workspace: every row these tests write is 'local' (716's default). */
const WS = 'local'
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
    expect(listSources({ workspaceId: WS, db })).toHaveLength(200)
    const result = listSourceLibrary({ workspaceId: WS, db, kind: 'pdf', status: 'done' })
    expect(result.sources).toHaveLength(1)
    expect(result.sources[0]?.title).toContain('Rare')
    expect(result.hasMore).toBe(false)
    expect(result.nextOffset).toBeNull()
  })
  it('orders equal priorities deterministically and pages through more than 200 rows', () => {
    const ids: number[] = []
    let offset = 0
    for (;;) {
      const page = listSourceLibrary({ workspaceId: WS, db, kind: 'article', limit: 24, offset })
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
      expect(listSourceLibrary({ workspaceId: WS, db, query }).sources).toHaveLength(1)
    expect(
      listSourceLibrary({ workspaceId: WS, db, query: 'not searched content' }).sources,
    ).toEqual([])
  })
  it('combines kind/status/title before limits and handles empty tails', () => {
    const result = listSourceLibrary({
      workspaceId: WS,
      db,
      query: 'Source',
      status: 'reading',
      limit: 3,
    })
    expect(result.sources).toHaveLength(3)
    expect(result.sources.every((source) => source.status === 'reading')).toBe(true)
    expect(result.nextOffset).toBe(3)
    expect(listSourceLibrary({ workspaceId: WS, db, offset: 99999 }).sources).toEqual([])
  })
  it('bounds raw repository limits and offsets without unbounded reads', () => {
    expect(
      listSourceLibrary({ workspaceId: WS, db, limit: Infinity, offset: NaN }).sources,
    ).toHaveLength(24)
    expect(listSourceLibrary({ workspaceId: WS, db, limit: 999999 }).sources).toHaveLength(100)
    expect(listSourceLibrary({ workspaceId: WS, db, limit: -1, offset: -5 }).sources).toHaveLength(
      24,
    )
  })
})

describe('a required scope is enforced, not only typed', () => {
  it('refuses a library read with no scope, instead of reading the widest query', () => {
    const noArgument = listSourceLibrary as unknown as () => unknown
    expect(() => noArgument()).toThrow(/needs a scope/)
  })
})
