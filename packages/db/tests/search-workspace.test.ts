/**
 * A workspace scope on the search engine (#7867).
 *
 * The engine half landed at `42a4fec82` with no test, and the assertions that matter here are the
 * positive ones: a scoped search has to return the caller's own rows. A test that only proves a
 * foreign row is absent also passes when the search returns nothing at all, which is the failure
 * mode a scope introduces - so every "not from another workspace" assertion below is paired with a
 * "and this row is here" one.
 *
 * The kinds with no workspace path are the engine's honest limit: a scoped call that names one is
 * refused, and a scoped call that names nothing drops them and says which (#7867).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  initDb,
  notes,
  cards,
  decks,
  countAll,
  searchAll,
  searchAllParsed,
  type LearningHubDB,
} from '../src/index'
import { UNSCOPABLE_SEARCH_KINDS, type SearchHit } from '../src/repos/search'

let db: LearningHubDB
let noteA: number
let noteB: number
let noteUnowned: number
let cardA: number
let cardB: number

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-ws-search-')), 'search.db') })
  const [deckA] = await db.insert(decks).values({ name: 'Deck A', workspaceId: 'ws-a' }).returning()
  const [deckB] = await db.insert(decks).values({ name: 'Deck B', workspaceId: 'ws-b' }).returning()
  const [a] = await db
    .insert(notes)
    .values({ title: 'Workspacetoken note A', content: 'body', workspaceId: 'ws-a' })
    .returning()
  const [b] = await db
    .insert(notes)
    .values({ title: 'Workspacetoken note B', content: 'body', workspaceId: 'ws-b' })
    .returning()
  const [u] = await db
    .insert(notes)
    .values({ title: 'Workspacetoken note unowned', content: 'body' })
    .returning()
  const [ca] = await db
    .insert(cards)
    .values({
      deckId: deckA!.id,
      workspaceId: 'ws-a',
      type: 'basic',
      due: new Date().toISOString(),
      content: { basic: { front: 'Workspacetoken card A', back: 'b' } },
    })
    .returning()
  const [cb] = await db
    .insert(cards)
    .values({
      deckId: deckB!.id,
      workspaceId: 'ws-b',
      type: 'basic',
      due: new Date().toISOString(),
      content: { basic: { front: 'Workspacetoken card B', back: 'b' } },
    })
    .returning()
  noteA = a!.id
  noteB = b!.id
  noteUnowned = u!.id
  cardA = ca!.id
  cardB = cb!.id
})

const has = (hits: readonly SearchHit[], kind: string, id: number) =>
  hits.some((hit) => hit.kind === kind && hit.id === id)

describe('a workspace scope on the search engine', () => {
  it('leaves an unscoped call install-wide, which is what the scope changes', () => {
    const all = searchAll(db, 'workspacetoken')
    expect(has(all.hits, 'note', noteA)).toBe(true)
    expect(has(all.hits, 'note', noteB)).toBe(true)
    expect(has(all.hits, 'note', noteUnowned)).toBe(true)
  })

  it("answers with the caller's own rows and never with another workspace's", () => {
    const result = searchAll(db, 'workspacetoken', 24, { workspaceId: 'ws-a' })
    expect(has(result.hits, 'note', noteA)).toBe(true)
    expect(has(result.hits, 'card', cardA)).toBe(true)
    expect(has(result.hits, 'note', noteB)).toBe(false)
    expect(has(result.hits, 'card', cardB)).toBe(false)
    // A row that carries no workspace is not this caller's, and a scope is not a widening.
    expect(has(result.hits, 'note', noteUnowned)).toBe(false)
  })

  it('names the kinds it could not search instead of answering as if it had searched them', () => {
    const result = searchAll(db, 'workspacetoken', 24, { workspaceId: 'ws-a' })
    expect(result.unscopedKinds?.length ?? 0).toBeGreaterThan(0)
    expect(result.unscopedKinds?.every((kind) => UNSCOPABLE_SEARCH_KINDS.includes(kind))).toBe(true)
    expect(result.unscopedKinds).toContain('mindmap')
    expect(result.hits.every((hit) => !UNSCOPABLE_SEARCH_KINDS.includes(hit.kind))).toBe(true)
  })

  it('refuses a scoped call that names a kind with no workspace path', () => {
    expect(() =>
      searchAll(db, 'workspacetoken', 24, { kind: 'mindmap', workspaceId: 'ws-a' }),
    ).toThrow(/cannot scope mindmap/)
  })

  it('scopes the LIKE fallback the same way when the shadow tables are missing', () => {
    db.run('ALTER TABLE fts_notes RENAME TO fts_notes_scoped_off')
    try {
      const result = searchAll(db, 'workspacetoken', 24, { workspaceId: 'ws-a' })
      expect(result.mode).toBe('like')
      expect(has(result.hits, 'note', noteA)).toBe(true)
      expect(has(result.hits, 'note', noteB)).toBe(false)
      expect(has(result.hits, 'note', noteUnowned)).toBe(false)
    } finally {
      db.run('ALTER TABLE fts_notes_scoped_off RENAME TO fts_notes')
    }
  })

  it('counts a scoped overview from the same rows the scope returns', () => {
    const counts = countAll(db, 'workspacetoken', { workspaceId: 'ws-a' })
    expect(counts.note).toBe(1)
    expect(counts.card).toBe(1)
    // A kind the scope cannot reach is not counted, so a group never advertises rows a scoped
    // search would refuse to return.
    for (const kind of UNSCOPABLE_SEARCH_KINDS) expect(counts[kind]).toBe(0)
  })

  it('drops a named kind a scope cannot reach in the parsed executor instead of throwing', () => {
    const result = searchAllParsed(
      db,
      {
        terms: ['workspacetoken'],
        phrases: [],
        excluded: [],
        filters: [{ key: 'kind', value: 'mindmap' }],
      },
      24,
      { workspaceId: 'ws-a' },
    )
    expect(result.hits).toEqual([])
    expect(result.unscopedKinds).toEqual(['mindmap'])
  })

  it('passes the scope through the parsed executor', () => {
    const result = searchAllParsed(
      db,
      { terms: ['workspacetoken'], phrases: [], excluded: [], filters: [] },
      24,
      { workspaceId: 'ws-a' },
    )
    expect(has(result.hits, 'note', noteA)).toBe(true)
    expect(has(result.hits, 'note', noteB)).toBe(false)
    expect(has(result.hits, 'note', noteUnowned)).toBe(false)
  })
})
