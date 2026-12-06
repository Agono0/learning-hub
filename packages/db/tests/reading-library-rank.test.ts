import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, sources, type LearningHubDB } from '../src/index'
import { listSourceLibrary } from '../src/repos/reading'

/** The install's own workspace: every row these tests write is 'local' (716's default). */
const WS = 'local'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: ':memory:' })
})
describe('Reading library ranked search', () => {
  it('puts the exact title first, then prefix, then the rest, across pages', () => {
    for (const [title, priority] of [
      ['Notes on Zebra', 99],
      ['Zebra', 1],
      ['Zebra crossing', 50],
    ] as const)
      db.insert(sources)
        .values({ title, content: 'x', priority, status: 'queued', kind: 'paste' })
        .run()
    const all = listSourceLibrary({ workspaceId: WS, db, query: 'zebra' }).sources.map(
      (source) => source.title,
    )
    expect(all).toEqual(['Zebra', 'Zebra crossing', 'Notes on Zebra'])
    const first = listSourceLibrary({ workspaceId: WS, db, query: 'zebra', limit: 2 })
    expect(first.sources.map((source) => source.title)).toEqual(['Zebra', 'Zebra crossing'])
    expect(first.hasMore).toBe(true)
    const second = listSourceLibrary({
      workspaceId: WS,
      db,
      query: 'zebra',
      limit: 2,
      offset: first.nextOffset ?? 0,
    })
    expect(second.sources.map((source) => source.title)).toEqual(['Notes on Zebra'])
    expect(second.hasMore).toBe(false)
  })
  it('a query with no match is empty, and the kind filter still applies', () => {
    expect(listSourceLibrary({ workspaceId: WS, db, query: 'no title like this' })).toEqual({
      sources: [],
      hasMore: false,
      nextOffset: null,
    })
    expect(listSourceLibrary({ workspaceId: WS, db, query: 'zebra', kind: 'pdf' }).sources).toEqual(
      [],
    )
  })
})
