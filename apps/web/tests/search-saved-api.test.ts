/** /api/search/saved over HTTP (spec 09 COL-125): who may ask, scope round trip, delete. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-search-saved-')), 'db.sqlite')

const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })
const json = { 'content-type': 'application/json' }

let route: typeof import('@/server/handlers/search/saved/route')
let db: typeof import('@learning-hub/db')
let workspaceId: string

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('@/server/handlers/search/saved/route')
  workspaceId = db.createPageWorkspace('Saved', db.db).id
})

const post = (body: unknown) =>
  route.POST(
    authed('http://localhost/api/search/saved', {
      method: 'POST',
      headers: json,
      body: JSON.stringify(body),
    }),
  )
const list = () => route.GET(authed(`http://localhost/api/search/saved?workspaceId=${workspaceId}`))

describe('who may ask', () => {
  it('answers 401 with no credential', async () => {
    expect(
      (await route.GET(new Request(`http://localhost/api/search/saved?workspaceId=${workspaceId}`)))
        .status,
    ).toBe(401)
  })
  it('answers 403 for a session pinned to another workspace', async () => {
    const session = db.createVerifiedSession(
      { actorId: 'owner', kind: 'browser', deviceLabel: 'other', workspaceId: 'w-other' },
      { db: db.db },
    )
    const res = await route.GET(
      new Request(`http://localhost/api/search/saved?workspaceId=${workspaceId}`, {
        headers: {
          cookie: `lh_session=${encodeURIComponent(session.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
      }),
    )
    expect(res.status).toBe(403)
  })
  it('answers 404 for a missing workspace, 400 with none', async () => {
    expect(
      (await route.GET(authed('http://localhost/api/search/saved?workspaceId=w-missing'))).status,
    ).toBe(404)
    expect((await route.GET(authed('http://localhost/api/search/saved'))).status).toBe(400)
    expect((await post({ workspaceId: 'w-missing', name: 'a', query: 'b' })).status).toBe(404)
  })
})

describe('saving, reopening and deleting', () => {
  it('saves a query with its scope and lists it with a link, no results', async () => {
    const res = await post({ workspaceId, name: 'خطط', query: 'الربع', scope: 'shared' })
    expect(res.status).toBe(201)
    const body = await (await list()).json()
    expect(body.searches).toHaveLength(1)
    expect(body.searches[0]).toMatchObject({ name: 'خطط', scope: 'shared', query: 'الربع' })
    expect(body.searches[0].link).toContain('scope=shared')
    expect(JSON.stringify(body)).not.toContain('results')
  })
  it('refuses an unknown scope and a duplicate name', async () => {
    expect((await post({ workspaceId, name: 'n2', query: 'q', scope: 'everyone' })).status).toBe(
      400,
    )
    expect((await post({ workspaceId, name: 'خطط', query: 'x' })).status).toBe(400)
  })
  it('defaults scope to all', async () => {
    await post({ workspaceId, name: 'plain', query: 'q' })
    const body = await (await list()).json()
    expect(body.searches.find((s: { name: string }) => s.name === 'plain').scope).toBe('all')
  })
  it('refuses the 51st saved search and says the number (COL-435 rule 5)', async () => {
    const live = async () => ((await (await list()).json()).searches as unknown[]).length
    const start = await live()
    for (let i = start; i < 50; i += 1) {
      expect((await post({ workspaceId, name: `cap ${i}`, query: `q${i}` })).status).toBe(201)
    }
    expect(await live()).toBe(50)
    const refused = await post({ workspaceId, name: 'one more', query: 'q' })
    expect(refused.status).toBe(409)
    expect((await refused.json()).detail).toMatchObject({
      messageId: 'collab.search.saved.cap',
      limit: 50,
    })
    // Deleting frees the slot: the ceiling counts live rows, not names ever used.
    await route.DELETE(
      authed(
        `http://localhost/api/search/saved?workspaceId=${workspaceId}&name=${encodeURIComponent(`cap ${start}`)}`,
        {
          method: 'DELETE',
        },
      ),
    )
    expect((await post({ workspaceId, name: 'after delete', query: 'q' })).status).toBe(201)
  })
  it('deletes by name, 404 for one that is not there, gone from the list', async () => {
    const del = (name: string) =>
      route.DELETE(
        authed(
          `http://localhost/api/search/saved?workspaceId=${workspaceId}&name=${encodeURIComponent(name)}`,
          { method: 'DELETE' },
        ),
      )
    expect((await del('plain')).status).toBe(200)
    expect((await del('plain')).status).toBe(404)
    const body = await (await list()).json()
    expect(body.searches.map((s: { name: string }) => s.name)).not.toContain('plain')
  })
})
