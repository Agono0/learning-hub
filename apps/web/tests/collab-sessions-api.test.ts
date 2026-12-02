/** /api/collab/sessions over a temp database (spec 09 COL-004, COL-086, COL-1284). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sessions-')), 'api.db')

type Sessions = typeof import('@/server/handlers/collab/sessions/route')
type Presence = typeof import('@/server/handlers/collab/presence/route')

let H: Sessions
let P: Presence
let scope = ''
let pageId = ''

const req = (qs: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/collab/sessions${qs}`, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const open = (extra: Record<string, unknown> = {}, qs = `?${scope}`) =>
  H.POST(req(qs, 'POST', { pageId, ...extra }, ownerHeaders()))

type Snapshot = {
  session: { id: string; pageId: string; closedAt: number | null; lastSeq: number } | null
  participants: { userId: string; state: string; tabCount: number; color: string }[]
}

const read = async () =>
  (await (
    await H.GET(req(`?${scope}&pageId=${pageId}`, 'GET', undefined, ownerHeaders()))
  ).json()) as Snapshot

beforeAll(async () => {
  H = await import('@/server/handlers/collab/sessions/route')
  P = await import('@/server/handlers/collab/presence/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const pages = await import('@/server/handlers/pages/route')
  const post = (path: string, body: unknown) =>
    new Request(`http://localhost/api/${path}`, {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  const w = await (
    await workspaces.POST(post('workspaces', { action: 'create', name: 'Collab' }))
  ).json()
  scope = `workspaceId=${w.workspace.id}`
  const doc = await (
    await pages.POST(post(`pages?${scope}`, { title: 'Doc', markdown: '# Doc\n' }))
  ).json()
  pageId = doc.page.id
})

describe('/api/collab/sessions', () => {
  it('answers 401 with no credential and 400 without a workspace', async () => {
    expect((await H.GET(req(`?${scope}&pageId=${pageId}`))).status).toBe(401)
    expect((await H.POST(req(`?${scope}`, 'POST', { pageId }))).status).toBe(401)
    expect((await open({}, '')).status).toBe(400)
  })

  it('starts with no session and nobody present', async () => {
    const before = await read()
    expect(before.session).toBeNull()
    expect(before.participants).toEqual([])
  })

  it('opens one session and joins it on a second call rather than starting a rival', async () => {
    const first = await open()
    expect(first.status).toBe(201)
    const body = (await first.json()) as { session: { id: string; closedAt: number | null } }
    expect(body.session.closedAt).toBeNull()

    const second = await open()
    expect(second.status).toBe(201)
    const again = (await second.json()) as { session: { id: string } }
    expect(again.session.id).toBe(body.session.id)
    expect((await read()).session?.id).toBe(body.session.id)
  })

  it('shows who is on the page, from the same presence rules /api/collab/presence uses', async () => {
    const beat = new Request(`http://localhost/api/collab/presence?${scope}`, {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({
        pageId,
        deviceId: 'd1',
        tabId: 't1',
        state: 'active',
        cursor: { blockId: 'b1', anchor: 0, head: 0 },
      }),
    })
    expect((await P.POST(beat)).status).toBe(200)
    const snapshot = await read()
    expect(snapshot.participants).toHaveLength(1)
    expect(snapshot.participants[0]!.tabCount).toBe(1)
    expect(snapshot.participants[0]!.color).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('closes with the owner reason, and answers 404 once there is nothing open', async () => {
    const closed = await H.DELETE(
      req(`?${scope}&pageId=${pageId}`, 'DELETE', undefined, ownerHeaders()),
    )
    expect(closed.status).toBe(200)
    expect(await closed.json()).toMatchObject({ ok: true, closed: 'closed-by-owner' })
    expect((await read()).session).toBeNull()
    expect(
      (await H.DELETE(req(`?${scope}&pageId=${pageId}`, 'DELETE', undefined, ownerHeaders())))
        .status,
    ).toBe(404)
  })

  it('opens a fresh session after the previous one closed', async () => {
    const reopened = await open()
    expect(reopened.status).toBe(201)
    const body = (await reopened.json()) as { session: { id: string; closedAt: number | null } }
    expect(body.session.closedAt).toBeNull()
  })

  it('answers 404 for a page in another workspace and refuses an unknown key', async () => {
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
    expect((await open({}, `?workspaceId=${w2.workspace.id}`)).status).toBe(404)
    expect((await open({ userId: 'someone' })).status).toBe(400)
  })
})
