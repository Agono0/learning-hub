/**
 * /api/search/result-link over HTTP (spec 09 COL-125): who may ask, and the four answers a shared
 * result link can give. The disclosure rules are asserted on the serialized body, because that is
 * what reaches the client.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-result-link-')), 'db.sqlite')

const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

let route: typeof import('@/server/handlers/search/result-link/route')
let db: typeof import('@learning-hub/db')
let workspaceId: string
let pageId: string
let blockIds: string[]

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('@/server/handlers/search/result-link/route')
  const workspace = db.createPageWorkspace('Result links', db.db)
  workspaceId = workspace.id
  const page = db.createStoredPage({
    workspaceId,
    title: 'Vigintiquintal plan',
    markdown: 'The gamboge-marker-9f2 line lives here.',
  })
  pageId = page.id
  blockIds = db.readPageBlocks(pageId, db.db).map((block) => block.id)
})

const get = (query: string) =>
  route.GET(authed(`http://localhost/api/search/result-link?${query}`)).then(async (res) => ({
    status: res.status,
    text: await res.text(),
  }))

describe('who may ask', () => {
  it('answers 401 with no credential', async () => {
    const res = await route.GET(
      new Request(
        `http://localhost/api/search/result-link?workspaceId=${workspaceId}&q=x&kind=page&id=${pageId}`,
      ),
    )
    expect(res.status).toBe(401)
  })

  it('answers 403 for a session pinned to another workspace', async () => {
    const session = db.createVerifiedSession(
      { actorId: 'owner', kind: 'browser', deviceLabel: 'other', workspaceId: 'w-other' },
      { db: db.db },
    )
    const res = await route.GET(
      new Request(
        `http://localhost/api/search/result-link?workspaceId=${workspaceId}&q=x&kind=page&id=${pageId}`,
        {
          headers: {
            cookie: `lh_session=${encodeURIComponent(session.token)}`,
            host: 'localhost',
            'sec-fetch-site': 'same-origin',
          },
        },
      ),
    )
    expect(res.status).toBe(403)
  })

  it('answers 404 for a workspace that is not there, and 400 with none', async () => {
    expect((await get('workspaceId=w-missing&q=x&kind=page&id=pg-1')).status).toBe(404)
    expect((await get('q=x&kind=page&id=pg-1')).status).toBe(400)
  })

  it('answers 400 for a link it cannot open', async () => {
    expect((await get(`workspaceId=${workspaceId}&q=x&kind=comment&id=pg-1`)).status).toBe(400)
  })
})

describe('the answers a link can give', () => {
  const ask = async (kind: string, id: string) => {
    const res = await route.GET(
      authed(
        `http://localhost/api/search/result-link?workspaceId=${workspaceId}&q=vigintiquintal&kind=${kind}&id=${encodeURIComponent(id)}`,
      ),
    )
    return { status: res.status, body: (await res.json()) as Record<string, unknown> }
  }

  it('opens a page result', async () => {
    const { status, body } = await ask('page', pageId)
    expect(status).toBe(200)
    expect(body.state).toBe('open-page')
    expect(body.openPath).toBe(`/pages/${pageId}`)
    expect(body.showTitle).toBe(false)
  })

  it('opens a block result at the block', async () => {
    const { body } = await ask('block', `${pageId}#${blockIds[0]}`)
    expect(body.state).toBe('open-block')
    expect(body.openPath).toBe(`/pages/${pageId}#${blockIds[0]}`)
  })

  it('opens the page with a note when the block is gone', async () => {
    const { body } = await ask('block', `${pageId}#bl-removed`)
    expect(body.state).toBe('open-page')
    expect(body.messageKey).toBe('collab.search.link.block-gone')
  })

  it('says gone for a page that is not here, and leaks no title', async () => {
    const res = await get(`workspaceId=${workspaceId}&q=vigintiquintal&kind=page&id=pg-not-here`)
    expect(res.status).toBe(200)
    const body = JSON.parse(res.text)
    expect(body.state).toBe('gone')
    expect(body.showTitle).toBe(false)
    // The page's own title and its marker text must not appear anywhere in the answer.
    expect(res.text).not.toContain('Vigintiquintal')
    expect(res.text).not.toContain('gamboge-marker-9f2')
  })

  it('never reports a title today: no access history exists yet', async () => {
    const { body } = await ask('page', pageId)
    expect(body.showTitle).toBe(false)
    expect(body.requestAccess).toBe(false)
  })
})
