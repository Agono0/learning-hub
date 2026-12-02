/** /api/search/shared over HTTP (spec 09 COL-120): who may ask, scope, the trash toggle. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-search-shared-')), 'db.sqlite')

const authed = (url: string) => new Request(url, { headers: ownerHeaders() })

let route: typeof import('@/server/handlers/search/shared/route')
let db: typeof import('@learning-hub/db')
let workspaceId: string

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('@/server/handlers/search/shared/route')
  workspaceId = db.createPageWorkspace('Shared', db.db).id
  // Two rows: one shared, one the learner's own, plus a shared row in the trash.
  const put = (pageId: string, text: string) =>
    db.indexPage(
      {
        pageId,
        workspaceId,
        entries: [{ blockId: pageId, kind: 'block', text }],
        nowMs: Date.now(),
      },
      db.db,
    )
  put('p-shared', 'fractions shared note')
  put('p-mine', 'fractions private note')
  put('p-trash', 'fractions deleted note')
  db.setPageScope({ pageId: 'p-mine', scope: 'mine' }, db.db)
  db.setPageScope({ pageId: 'p-trash', trashed: true }, db.db)
})

const url = (extra = '') =>
  `http://localhost/api/search/shared?workspaceId=${workspaceId}&q=fractions${extra}`

describe('who may ask', () => {
  it('answers 401 with no credential', async () => {
    expect((await route.GET(new Request(url()))).status).toBe(401)
  })

  it('answers 403 for a session pinned to another workspace', async () => {
    const session = db.createVerifiedSession(
      { actorId: 'owner', kind: 'browser', deviceLabel: 'other', workspaceId: 'w-other' },
      { db: db.db },
    )
    const res = await route.GET(
      new Request(url(), {
        headers: {
          cookie: `lh_session=${encodeURIComponent(session.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
      }),
    )
    expect(res.status).toBe(403)
  })

  it('answers 404 for a missing workspace and 400 for no workspace or no query', async () => {
    expect(
      (
        await route.GET(
          authed('http://localhost/api/search/shared?workspaceId=w-missing&q=fractions'),
        )
      ).status,
    ).toBe(404)
    expect((await route.GET(authed('http://localhost/api/search/shared?q=fractions'))).status).toBe(
      400,
    )
    expect(
      (await route.GET(authed(`http://localhost/api/search/shared?workspaceId=${workspaceId}`)))
        .status,
    ).toBe(400)
  })
})

describe('scope and the trash toggle', () => {
  it('returns both scopes by default and one when asked', async () => {
    const all = await (await route.GET(authed(url()))).json()
    expect(all.results.map((r: { pageId: string }) => r.pageId).sort()).toEqual([
      'p-mine',
      'p-shared',
    ])
    const shared = await (await route.GET(authed(url('&scope=shared')))).json()
    expect(shared.results.map((r: { pageId: string }) => r.pageId)).toEqual(['p-shared'])
    const mine = await (await route.GET(authed(url('&scope=mine')))).json()
    expect(mine.results.map((r: { pageId: string }) => r.pageId)).toEqual(['p-mine'])
  })

  it('leaves trash out until the toggle asks, then labels it', async () => {
    const off = await (await route.GET(authed(url()))).json()
    expect(off.results.map((r: { pageId: string }) => r.pageId)).not.toContain('p-trash')
    const on = await (await route.GET(authed(url('&trash=1')))).json()
    const trashed = on.results.find((r: { pageId: string }) => r.pageId === 'p-trash')
    expect(trashed.trashLabelKey).toBe('collab.search.trash')
  })

  it('refuses an unknown scope', async () => {
    expect((await route.GET(authed(url('&scope=everyone')))).status).toBe(400)
  })
})
