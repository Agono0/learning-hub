/**
 * Index freshness and the local rebuild over HTTP (spec 09 COL-122): who may ask, the freshness
 * line that only appears when the index lags, a rebuild that reports progress and is idempotent,
 * and a deleted page that stops being findable until it is restored.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-search-index-')), 'db.sqlite')

const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

let route: typeof import('@/server/handlers/search/index/route')
let db: typeof import('@learning-hub/db')
let workspaceId: string
let pageId: string
let blocks: string[]

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('@/server/handlers/search/index/route')
  const workspace = db.createPageWorkspace('Search index', db.db)
  workspaceId = workspace.id
  const page = db.createStoredPage({
    workspaceId,
    title: 'Quarterly plan',
    markdown: 'The vigintiquintal marker lives here.',
  })
  pageId = page.id
  blocks = db.readPageBlocks(pageId, db.db).map((block) => block.id)
})

const get = (query: string) =>
  route.GET(authed(`http://localhost/api/search/index?${query}`)).then(async (res) => ({
    status: res.status,
    body: await res.json(),
  }))

describe('who may ask', () => {
  it('answers 401 with no credential', async () => {
    const res = await route.GET(
      new Request(`http://localhost/api/search/index?workspaceId=${workspaceId}`),
    )
    expect(res.status).toBe(401)
  })

  it('answers 403 for a session pinned to another workspace', async () => {
    const session = db.createVerifiedSession(
      { actorId: 'owner', kind: 'browser', deviceLabel: 'other', workspaceId: 'w-other' },
      { db: db.db },
    )
    const res = await route.GET(
      new Request(`http://localhost/api/search/index?workspaceId=${workspaceId}`, {
        headers: {
          cookie: `lh_session=${encodeURIComponent(session.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
      }),
    )
    expect(res.status).toBe(403)
  })

  it('answers 404 for another workspace, and 400 with none', async () => {
    expect((await get('workspaceId=w-missing')).status).toBe(404)
    expect((await get('workspaceId=')).status).toBe(400)
  })
})

describe('the freshness line', () => {
  it('stays quiet while the index keeps up', async () => {
    const { status, body } = await get(`workspaceId=${workspaceId}`)
    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.freshness).toBeNull()
    expect(body.state.indexVersion).toBe(1)
    // No state row yet: the version marker is missing, so a rebuild is required rather than assumed.
    expect(body.state.rebuildRequired).toBe(true)
  })

  it('appears once the content is more than a minute ahead of the index', async () => {
    const indexedAt = Date.now() - 180_000
    db.indexPage(
      {
        pageId,
        workspaceId,
        entries: [{ blockId: blocks[0], kind: 'block', text: 'x' }],
        nowMs: indexedAt,
      },
      db.db,
    )
    db.noteContentChange({ nowMs: Date.now() }, db.db)
    const { body } = await get(`workspaceId=${workspaceId}`)
    expect(body.freshness?.code).toBe('search.index-stale')
    expect(body.freshness?.ageMs).toBeGreaterThan(60_000)
  })
})

describe('a rebuild', () => {
  it('reports progress and finishes at 100', async () => {
    const first = await route.POST(
      authed('http://localhost/api/search/index', post({ workspaceId, limit: 1 })),
    )
    expect(first.status).toBe(200)
    const firstBody = await first.json()
    expect(firstBody.event).toBe('search.reindexed')
    expect(firstBody.progress.total).toBeGreaterThanOrEqual(1)
    const second = await route.POST(
      authed('http://localhost/api/search/index', post({ workspaceId, offset: 1, limit: 500 })),
    )
    expect((await second.json()).progress.percent).toBe(100)
    expect((await get(`workspaceId=${workspaceId}`)).body.state.rebuildRequired).toBe(false)
  })

  it('produces the same index twice for the same content', async () => {
    const before = db.dumpIndex(db.db)
    db.rebuildIndexChunk({ workspaceId, nowMs: Date.now() }, db.db)
    db.rebuildIndexChunk({ workspaceId, nowMs: Date.now() }, db.db)
    const after = db.dumpIndex(db.db)
    expect(db.sameDump(before, after)).toBe(true)
  })

  it('refuses a body it cannot read', async () => {
    const res = await route.POST(
      authed('http://localhost/api/search/index', post({ workspaceId: '' })),
    )
    expect(res.status).toBe(400)
  })
})

describe('delete and restore', () => {
  it('cannot find a deleted page, and finds it again after a restore re-index', () => {
    expect(db.searchIndex({ workspaceId, query: 'vigintiquintal' }, db.db)).toHaveLength(1)
    db.removePageFromIndex({ pageId }, db.db)
    expect(db.searchIndex({ workspaceId, query: 'vigintiquintal' }, db.db)).toHaveLength(0)
    db.reindexOnRestore({ pageId, workspaceId, nowMs: Date.now() }, db.db)
    expect(db.searchIndex({ workspaceId, query: 'vigintiquintal' }, db.db)).toHaveLength(1)
  })
})
