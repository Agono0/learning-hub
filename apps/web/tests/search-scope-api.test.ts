/**
 * Search scopes (QRY-006): `scope=` asks for a named group of kinds, `kinds=` says the same thing
 * spelled out, a scoped page is 25 hits with a `nextOffset`, and the `All` overview carries a count
 * per group so a group can offer 'See all N in Notes'.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scope-api-')), 'db.sqlite')

let GET: typeof import('@/server/handlers/search/route').GET

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  GET = (await import('@/server/handlers/search/route')).GET
  // 30 notes and 2 captures, all matching the same word: the scope page has to page, and the
  // overview has to count each group.
  for (let index = 0; index < 30; index++)
    db.db
      .insert(db.notes)
      .values({ title: `Note ${index}`, content: `scopeword ${index}` })
      .run()
  db.db.insert(db.quickCaptures).values({ text: 'scopeword capture one' }).run()
  db.db.insert(db.quickCaptures).values({ text: 'scopeword capture two' }).run()
})

const get = async (query: string) => {
  const res = await GET(
    new Request(`http://localhost/api/search?${query}`, { headers: ownerHeaders() }),
  )
  return { status: res.status, body: await res.json() }
}

describe('the page and core agree on the scopes', () => {
  it('uses the same page size and the same scope names', async () => {
    const core = await import('@learning-hub/core/capture/global-search')
    const lib = await import('@/lib/scoped-search')
    expect(lib.SCOPE_PAGE_SIZE).toBe(core.SCOPE_PAGE_SIZE)
    expect(Object.keys(lib.SCOPE_LABELS).sort()).toEqual([...core.SEARCH_SCOPES].sort())
  })
})

describe('a scope names a group of kinds', () => {
  it('returns only the notes group, 25 to a page, with a next offset', async () => {
    const { status, body } = await get('q=scopeword&scope=notes')
    expect(status).toBe(200)
    expect(body.hits.length).toBe(25)
    for (const hit of body.hits)
      expect(['note', 'journal', 'sq3r', 'chat', 'goal', 'habit']).toContain(hit.kind)
    expect(body.hasMore).toBe(true)
    expect(body.nextOffset).toBe(25)
  })

  it('pages with offset and stops when the scope is exhausted', async () => {
    const { body } = await get('q=scopeword&scope=notes&offset=25')
    expect(body.hits.length).toBe(5)
    expect(body.hasMore).toBe(false)
    expect(body.nextOffset).toBeNull()
  })

  it('takes the same thing spelled out as kinds', async () => {
    const { body } = await get('q=scopeword&kinds=capture')
    expect(body.hits.length).toBe(2)
    for (const hit of body.hits) expect(hit.kind).toBe('capture')
  })

  it('refuses a scope or kind it does not know', async () => {
    expect((await get('q=scopeword&scope=everything')).status).toBe(400)
    expect((await get('q=scopeword&kinds=note,poem')).status).toBe(400)
  })
})

describe('the All overview counts each group', () => {
  it('counts what each scope would return, capped for display', async () => {
    const { body } = await get('q=scopeword&scope=all')
    expect(body.counts).toBeTruthy()
    expect(body.counts.notes).toBe('30')
    expect(body.counts.captures).toBe('2')
    expect(body.counts.reading).toBe('0')
    expect(body.counts.cards).toBe('0')
    // #5074: the kinds no named scope covers are counted too, so the All overview's trailing
    // section carries a number like every other section's. This fixture has none of them.
    expect(body.counts.ungrouped).toBe('0')
  })

  it('carries no counts for a scope, where there is nothing to group', async () => {
    const { body } = await get('q=scopeword&scope=notes')
    expect(body.counts ?? null).toBeNull()
  })
})
