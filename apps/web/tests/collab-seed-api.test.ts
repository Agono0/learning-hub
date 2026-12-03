/** /api/collab/seed over a temp database (spec 09 COL-001, ADR 0005). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { PageDoc, type Op } from '@learning-hub/core/collab-merge'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-seed-')), 'api.db')

type Route = typeof import('@/server/handlers/collab/seed/route')
let H: Route
let scope = ''
let workspaceId = ''
let pageId = ''

const req = (qs: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/collab/seed${qs}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const status = async () =>
  (await (
    await H.GET(req(`?${scope}&pageId=${pageId}`, 'GET', undefined, ownerHeaders()))
  ).json()) as { live: boolean; seeded: boolean; lastSeq: number }
const seed = (qs = `?${scope}`, id = pageId) =>
  H.POST(req(qs, 'POST', { pageId: id }, ownerHeaders()))

beforeAll(async () => {
  H = await import('@/server/handlers/collab/seed/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const pages = await import('@/server/handlers/pages/route')
  const post = (path: string, body: unknown) =>
    new Request(`http://localhost/api/${path}`, {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  const w = await (
    await workspaces.POST(post('workspaces', { action: 'create', name: 'O' }))
  ).json()
  workspaceId = w.workspace.id
  scope = `workspaceId=${workspaceId}`
  const doc = await (
    await pages.POST(post(`pages?${scope}`, { title: 'Doc', markdown: '# Doc\n\nHello there\n' }))
  ).json()
  pageId = doc.page.id
})

describe('/api/collab/seed', () => {
  it('answers 401 with no credential and 403 for a session that is not the owner', async () => {
    expect((await H.GET(req(`?${scope}&pageId=${pageId}`))).status).toBe(401)
    expect((await H.POST(req(`?${scope}`, 'POST', { pageId }))).status).toBe(401)
    const db = await import('@learning-hub/db')
    ownerHeaders()
    const foreign = db.createVerifiedSession({
      actorId: 'someone-else',
      kind: 'browser',
      deviceLabel: 'f',
    })
    const headers = {
      cookie: `lh_session=${encodeURIComponent(foreign.token)}`,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    }
    expect((await H.GET(req(`?${scope}&pageId=${pageId}`, 'GET', undefined, headers))).status).toBe(
      403,
    )
    expect((await H.POST(req(`?${scope}`, 'POST', { pageId }, headers))).status).toBe(403)
  })

  it('is off by default and refuses to seed with collab_off', async () => {
    expect(await status()).toMatchObject({ live: false, seeded: false, lastSeq: 0 })
    const res = await seed()
    expect(res.status).toBe(409)
    expect(await status()).toMatchObject({ seeded: false })
  })

  it('seeds the saved text blocks once when the flag is on', async () => {
    const db = await import('@learning-hub/db')
    db.collabFlagRepo.setLive(workspaceId, true)
    expect((await status()).live).toBe(true)
    const first = await seed()
    expect(first.status).toBe(201)
    expect(await first.json()).toMatchObject({ ok: true, seeded: true })
    const again = await seed()
    expect(again.status).toBe(200)
    expect(await again.json()).toMatchObject({ seeded: false })
    const after = await status()
    expect(after.seeded).toBe(true)
    const ops = db.collabOpsRepo.listOpsSince(pageId, 0, 1000)
    const doc = new PageDoc('r')
    doc.merge(ops.map((o) => JSON.parse(o.opJson) as Op))
    expect(doc.serialize().map((b) => b.text)).toEqual(['Doc', 'Hello there'])
  })

  it('answers 404 for a page in another workspace and 400 without a workspace', async () => {
    const other = await import('@/server/handlers/workspaces/route')
    const w2 = await (
      await other.POST(
        new Request('http://localhost/api/workspaces', {
          method: 'POST',
          headers: { ...ownerHeaders(), 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'create', name: 'Other' }),
        }),
      )
    ).json()
    expect((await seed(`?workspaceId=${w2.workspace.id}`)).status).toBe(404)
    expect((await seed('')).status).toBe(400)
  })
})
