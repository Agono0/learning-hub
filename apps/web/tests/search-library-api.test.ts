/**
 * /api/search/library and /api/search/ink against an isolated temp database (SRCH-1).
 *
 * Migration 665 is registered by the orchestra; the test applies it directly like the repository test does.
 * Covers what the pure tests cannot see: the zod and 400 paths, the opt-in rule on the recognizer's entry, deleted
 * handwriting leaving search, and the state the route names when the index is not built.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-search-library-')), 'api.db')

const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })
const json = (url: string, method: string, body: unknown) =>
  authed(`http://localhost${url}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

let Library: typeof import('@/server/handlers/search/library/route')
let Ink: typeof import('@/server/handlers/search/ink/route')
let dbm: typeof import('@learning-hub/db')
let sources: typeof import('@/server/search-sources')

const search = async (query: string) => {
  const res = await Library.GET(authed(`http://localhost/api/search/library?${query}`))
  return { status: res.status, body: (await res.json()) as Record<string, any> }
}

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  const { inkPagesMigration } = await import('../../../packages/db/src/migrations/385-ink-pages')
  const { inkSearchMigration } = await import('../../../packages/db/src/migrations/665-ink-search')
  const { createMigrationContext } = await import('../../../packages/db/src/migrations')
  const ctx = createMigrationContext(dbm.getRawDb())
  inkPagesMigration.up(ctx)
  inkSearchMigration.up(ctx)
  Library = await import('@/server/handlers/search/library/route')
  Ink = await import('@/server/handlers/search/ink/route')
  sources = await import('@/server/search-sources')
  const raw = dbm.getRawDb()
  raw.exec(
    `INSERT INTO sources (kind, title, content, added_at) VALUES ('article', 'Memory palaces', 'the method of loci', '2026-11-01')`,
  )
  raw.exec(
    `INSERT INTO highlights (source_id, text, note, triaged, created_at) VALUES (1, 'loci anchor each fact', 'try this', 0, '2026-11-02')`,
  )
  raw.exec(
    `INSERT INTO highlights (source_id, text, triaged, created_at) VALUES (1, 'loci thrown away', 2, '2026-11-02')`,
  )
  dbm.inkRepo.savePage({
    ownerType: 'note',
    ownerId: 'n1',
    pageNo: 0,
    width: 10,
    height: 10,
    authorId: 'u',
  })
})

describe('GET /api/search/library', () => {
  it('answers idle and too-short without reading', async () => {
    expect((await search('q=')).body.state).toBe('idle')
    expect((await search('q=ab')).body.state).toBe('too-short')
  })

  it('finds documents and highlights, and filters highlights by triage state', async () => {
    const all = await search('q=loci')
    expect(all.body.state).toBe('results')
    expect(all.body.groups.map((g: any) => g.kind)).toEqual(['document', 'highlight'])
    expect(all.body.groups[1].hits.map((h: any) => h.stateKey)).toEqual(['l6.search.triage.new'])
    const discarded = await search('q=loci&state=discarded&kind=highlight')
    expect(discarded.body.groups[0].hits.map((h: any) => h.stateKey)).toEqual([
      'l6.search.triage.discarded',
    ])
  })

  it('says nothing matched, in its own state', async () => {
    const r = await search('q=zzzzqq')
    expect(r.body.state).toBe('no-match')
    expect(r.body.actions).toHaveLength(2)
  })

  it('refuses an unknown kind, state or an over-long query', async () => {
    expect((await search('q=loci&kind=nope')).status).toBe(400)
    expect((await search('q=loci&state=nope')).status).toBe(400)
    expect((await search(`q=${'a'.repeat(401)}`)).status).toBe(400)
  })

  it('404s a workspace that is not there', async () => {
    expect((await search('q=loci&workspaceId=nope')).status).toBe(404)
  })

  it('names the index as not built for a workspace with pages and no index', async () => {
    const ws = dbm.createPageWorkspace('Search ws')
    dbm.createStoredPage({ workspaceId: ws.id, title: 'A page', markdown: 'hello' })
    const r = await search(`q=loci&workspaceId=${ws.id}`)
    expect(r.body.state).toBe('building')
    expect(r.body.indexState).toBe('missing')
    expect(r.body.skippedKinds).toEqual(['attachment', 'ext:ink-regions'])
    expect(r.body.groups.map((g: any) => g.kind)).toContain('document')
  })

  it('reads an extra source a provider registered, and lists its kind as valid', async () => {
    sources.searchSources.register({
      id: 'pen-ocr',
      labelKey: 'x',
      collect: () => [{ id: 'e1', documentId: 'd', title: 'Pen', text: 'osmosis scribble' }],
    })
    const r = await search('q=osmosis&kind=ext:pen-ocr')
    expect(r.body.groups[0].kind).toBe('ext:pen-ocr')
    sources.searchSources.unregister('pen-ocr')
    expect((await search('q=osmosis&kind=ext:pen-ocr')).status).toBe(400)
  })
})

describe('handwriting through /api/search/ink', () => {
  const owner = { ownerType: 'note', ownerId: 'n1' }
  const recognition = {
    ...owner,
    pageNo: 0,
    text: 'the integral of sine',
    confidence: 0.95,
    modelVersion: 'm1',
  }

  it('refuses recognition for a notebook that was not turned on', async () => {
    const res = await Ink.POST(json('/api/search/ink', 'POST', recognition))
    expect(res.status).toBe(409)
    expect(((await (await search('q=integral')).body.groups) as unknown[]).length).toBe(0)
  })

  it('searches handwriting only after opt-in, marks it as recognized and names unrecognized pages', async () => {
    expect(
      (await Ink.PUT(json('/api/search/ink', 'PUT', { ...owner, enabled: true }))).status,
    ).toBe(200)
    expect((await Ink.POST(json('/api/search/ink', 'POST', recognition))).status).toBe(200)
    const r = await search('q=integral')
    const hit = r.body.groups[0].hits[0]
    expect(hit).toMatchObject({ kind: 'ink', recognized: true, band: 'high' })
    expect(r.body.inkCountLineKey).toBe('l6.search.ink.allRecognized')
  })

  it('takes handwriting out of search when the notebook is turned off', async () => {
    const off = await Ink.PUT(json('/api/search/ink', 'PUT', { ...owner, enabled: false }))
    expect((await off.json()).deletedText).toBe(1)
    expect((await search('q=integral')).body.state).toBe('no-match')
  })

  it('validates its bodies and the empty and missing-page cases', async () => {
    expect(
      (
        await Ink.PUT(
          json('/api/search/ink', 'PUT', { ownerType: 'x', ownerId: 'n', enabled: true }),
        )
      ).status,
    ).toBe(400)
    await Ink.PUT(json('/api/search/ink', 'PUT', { ...owner, enabled: true }))
    expect(
      (await Ink.POST(json('/api/search/ink', 'POST', { ...recognition, text: ' ' }))).status,
    ).toBe(422)
    expect(
      (await Ink.POST(json('/api/search/ink', 'POST', { ...recognition, pageNo: 7 }))).status,
    ).toBe(404)
    const list = await (await Ink.GET(authed('http://localhost/api/search/ink'))).json()
    expect(list.owners[0]).toMatchObject({ ownerId: 'n1', optedIn: true })
  })
})
