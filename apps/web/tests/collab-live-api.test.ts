/** /api/collab/live over a temp database (spec 09 COL-001): the live editing switch. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { PageDoc, seedBlocksFromTree, type Op } from '@learning-hub/core/collab-merge'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-live-')), 'api.db')

type Route = typeof import('@/server/handlers/collab/live/route')
let H: Route
let scope = ''

const req = (qs: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/collab/live${qs}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const get = async () =>
  (await (await H.GET(req(`?${scope}`, 'GET', undefined, ownerHeaders()))).json()) as {
    live: boolean
  }
const put = (live: unknown, qs = `?${scope}`) => H.PUT(req(qs, 'PUT', { live }, ownerHeaders()))

beforeAll(async () => {
  H = await import('@/server/handlers/collab/live/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const w = await (
    await workspaces.POST(
      new Request('http://localhost/api/workspaces', {
        method: 'POST',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'create', name: 'O' }),
      }),
    )
  ).json()
  scope = `workspaceId=${w.workspace.id}`
})

describe('/api/collab/live', () => {
  it('answers 401 with no credential and 403 for a session that is not the owner', async () => {
    expect((await H.GET(req(`?${scope}`))).status).toBe(401)
    expect((await H.PUT(req(`?${scope}`, 'PUT', { live: true }))).status).toBe(401)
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
    expect((await H.GET(req(`?${scope}`, 'GET', undefined, headers))).status).toBe(403)
    expect((await H.PUT(req(`?${scope}`, 'PUT', { live: true }, headers))).status).toBe(403)
    expect((await get()).live).toBe(false)
  })

  it('is off by default and switches on and off', async () => {
    expect((await get()).live).toBe(false)
    expect(await (await put(true)).json()).toMatchObject({ ok: true, live: true })
    expect((await get()).live).toBe(true)
    await put(false)
    expect((await get()).live).toBe(false)
  })

  it('refuses a non-boolean body and a missing workspace', async () => {
    expect((await put('yes')).status).toBe(400)
    expect((await put(true, '')).status).toBe(400)
  })

  it('realigns a seeded page with its off-window edits on the off-to-on transition only', async () => {
    const db = await import('@learning-hub/db')
    const pages = await import('@/server/handlers/pages/route')
    const blocks = await import('@/server/handlers/pages/[id]/blocks/route')
    const post = (path: string, body: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method: 'POST',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
    const patch = (path: string, body: unknown) =>
      new Request(`http://localhost/api/${path}`, {
        method: 'PATCH',
        headers: { ...ownerHeaders(), 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
    const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
    const doc = await (
      await pages.POST(post(`pages?${scope}`, { title: 'Doc', markdown: 'Before' }))
    ).json()
    const pageId = doc.page.id as string

    // On, seeded, off again: the starting point of a rollback.
    await put(true)
    db.collabSeedRepo.seedPage(pageId, () => seedBlocksFromTree(db.readPageBlocks(pageId)))
    await put(false)

    // The saved page keeps changing through the REST path while live editing is off.
    const tree = await (
      await blocks.GET(
        new Request(`http://localhost/api/pages/${pageId}/blocks?${scope}`, {
          headers: ownerHeaders(),
        }),
        ctx(pageId),
      )
    ).json()
    const rowId = tree.blocks[0].id as string
    await blocks.PATCH(
      patch(`pages/${pageId}/blocks?${scope}`, {
        ops: [{ kind: 'update', id: rowId, text: [{ t: 'Edited while off' }] }],
      }),
      ctx(pageId),
    )

    // Back on: the transition realigns the log with the saved page.
    const seqBefore = db.collabOpsRepo.lastSeq(pageId)
    await put(true)
    const ops = db.collabOpsRepo.listOpsSince(pageId, 0, 1000)
    const replay = new PageDoc('r')
    replay.merge(ops.map((o) => JSON.parse(o.opJson) as Op))
    expect(replay.textOf(rowId)).toBe('Edited while off')
    expect(db.collabOpsRepo.lastSeq(pageId)).toBeGreaterThan(seqBefore)

    // Already on: switching on again writes nothing.
    const seqLive = db.collabOpsRepo.lastSeq(pageId)
    await put(true)
    expect(db.collabOpsRepo.lastSeq(pageId)).toBe(seqLive)
  })
})
