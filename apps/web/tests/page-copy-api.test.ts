/** /api/pages/[id]/copy over HTTP (spec 09 COL-431): who may copy, what comes back, refusals. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-page-copy-')), 'db.sqlite')

const json = { 'content-type': 'application/json' }
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

let route: typeof import('@/server/handlers/pages/[id]/copy/route')
let db: typeof import('@learning-hub/db')
let workspaceId: string
let pageId: string
let otherWorkspaceId: string

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('@/server/handlers/pages/[id]/copy/route')
  workspaceId = db.createPageWorkspace('Copy', db.db).id
  pageId = db.createStoredPage({
    workspaceId,
    title: 'Fractions',
    markdown: 'A half is one of two equal parts.',
  }).id
  otherWorkspaceId = db.createPageWorkspace('Elsewhere', db.db).id
})

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const post = (id: string, body: unknown, init?: RequestInit) =>
  route.POST(
    authed(`http://localhost/api/pages/${id}/copy?workspaceId=${workspaceId}`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify(body),
      ...init,
    }),
    ctx(id),
  )

describe('who may copy', () => {
  it('answers 401 with no credential', async () => {
    const res = await route.POST(
      new Request(`http://localhost/api/pages/${pageId}/copy?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: json,
        body: JSON.stringify({ scope: 'page' }),
      }),
      ctx(pageId),
    )
    expect(res.status).toBe(401)
  })

  it('answers 403 for a session pinned to another workspace', async () => {
    const session = db.createVerifiedSession(
      { actorId: 'owner', kind: 'browser', deviceLabel: 'other', workspaceId: otherWorkspaceId },
      { db: db.db },
    )
    const res = await route.POST(
      new Request(`http://localhost/api/pages/${pageId}/copy?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: {
          ...json,
          cookie: `lh_session=${encodeURIComponent(session.token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
        },
        body: JSON.stringify({ scope: 'page' }),
      }),
      ctx(pageId),
    )
    expect(res.status).toBe(403)
  })

  it('answers 404 for a page that is not in this workspace', async () => {
    const res = await post('no-such-page', { scope: 'page' })
    expect(res.status).toBe(404)
  })
})

describe('copying', () => {
  it('copies a snippet with its title and author', async () => {
    const res = await post(pageId, {
      scope: 'snippet',
      author: 'Mona',
      snippet: 'a half is one of two equal parts',
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; text: string }
    expect(body.ok).toBe(true)
    expect(body.text).toContain('Fractions')
    expect(body.text).toContain('Mona')
  })

  it('copies the current page text', async () => {
    const res = await post(pageId, { scope: 'page' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { text: string }
    expect(body.text).toContain('A half is one of two equal parts.')
  })

  it('refuses an older version with 409', async () => {
    const res = await post(pageId, { scope: 'page', version: 9999 })
    expect(res.status).toBe(409)
  })

  it('refuses an unknown scope with 400', async () => {
    const res = await post(pageId, { scope: 'everything' })
    expect(res.status).toBe(400)
  })
})
