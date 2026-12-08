/** /api/collab/presence over a temp database (spec 09 COL-002, COL-003). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
import { makeTestMember } from './helpers/member-session'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-presence-')), 'api.db')

type Route = typeof import('@/server/handlers/collab/presence/route')
let H: Route
let scope = ''
let pageId = ''

const req = (qs: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost/api/collab/presence${qs}`, {
    method,
    headers: {
      ...headers,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const beat = (body: Record<string, unknown>, qs = `?${scope}`) =>
  H.POST(
    req(
      qs,
      'POST',
      { pageId, deviceId: 'd1', tabId: 't1', state: 'viewing', ...body },
      ownerHeaders(),
    ),
  )
const snap = async () =>
  (await (
    await H.GET(req(`?${scope}&pageId=${pageId}`, 'GET', undefined, ownerHeaders()))
  ).json()) as {
    self: string
    participants: {
      userId: string
      state: string
      tabCount: number
      deviceCount: number
      color: string
    }[]
    cursors: unknown[]
  }

beforeAll(async () => {
  H = await import('@/server/handlers/collab/presence/route')
  const workspaces = await import('@/server/handlers/workspaces/route')
  const pages = await import('@/server/handlers/pages/route')
  const post = (path: string, body: unknown) =>
    new Request(`http://localhost/api/${path}`, {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  const w = await (
    await workspaces.POST(post('workspaces', { action: 'create', name: 'P' }))
  ).json()
  scope = `workspaceId=${w.workspace.id}`
  const doc = await (
    await pages.POST(post(`pages?${scope}`, { title: 'Doc', markdown: '# Doc\n' }))
  ).json()
  pageId = doc.page.id
})

describe('/api/collab/presence', () => {
  it('answers 401 with no credential for every method, and stores nothing', async () => {
    const body = { pageId, deviceId: 'd1', tabId: 't1', state: 'viewing' }
    expect((await H.GET(req(`?${scope}&pageId=${pageId}`))).status).toBe(401)
    expect((await H.POST(req(`?${scope}`, 'POST', body))).status).toBe(401)
    expect(
      (await H.DELETE(req(`?${scope}&pageId=${pageId}&deviceId=d1&tabId=t1`, 'DELETE'))).status,
    ).toBe(401)
    expect((await snap()).participants).toEqual([])
  })

  it('answers 403 for a session that is not the owner', async () => {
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
    expect(
      (
        await H.POST(
          req(
            `?${scope}`,
            'POST',
            { pageId, deviceId: 'x', tabId: 'y', state: 'viewing' },
            headers,
          ),
        )
      ).status,
    ).toBe(403)
  })

  it('records a heartbeat as the verified owner and returns the snapshot', async () => {
    const res = await beat({ state: 'editing', cursor: { blockId: 'b1', anchor: 2, head: 4 } })
    expect(res.status).toBe(200)
    const out = (await res.json()) as Awaited<ReturnType<typeof snap>>
    expect(out.participants).toHaveLength(1)
    expect(out.participants[0]!.userId).toBe(out.self)
    expect(out.participants[0]!.state).toBe('editing')
    expect(out.participants[0]!.color).toMatch(/^#[0-9a-f]{6}$/)
    // Own cursor is not echoed back.
    expect(out.cursors).toEqual([])
  })

  it('collapses two tabs and two devices of the owner to one entry', async () => {
    await beat({ tabId: 't2', state: 'idle' })
    await beat({ deviceId: 'd2', tabId: 't3', state: 'away' })
    const s = await snap()
    expect(s.participants).toHaveLength(1)
    expect(s.participants[0]).toMatchObject({ tabCount: 3, deviceCount: 2, state: 'editing' })
  })

  it('refuses a body that names a user, an offline state or an unknown key', async () => {
    expect((await beat({ userId: 'someone-else' })).status).toBe(400)
    expect((await beat({ state: 'offline' })).status).toBe(400)
    expect((await beat({ tabId: '' })).status).toBe(400)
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
    const res = await beat({}, `?workspaceId=${w2.workspace.id}`)
    expect(res.status).toBe(404)
    expect((await beat({}, '')).status).toBe(400)
  })

  it('closes one tab cleanly', async () => {
    const qs = `?${scope}&pageId=${pageId}&deviceId=d1&tabId=t2`
    const res = await H.DELETE(req(qs, 'DELETE', undefined, ownerHeaders()))
    expect(await res.json()).toMatchObject({ ok: true, removed: true })
    const again = await H.DELETE(req(qs, 'DELETE', undefined, ownerHeaders()))
    expect(await again.json()).toMatchObject({ removed: false })
    expect((await snap()).participants[0]!.tabCount).toBe(2)
  })

  // The seat decides the state, not the page role that admitted the member: the page role says
  // whether they may be here at all (`scoped`), and the seat's `collab.edit` decides whether their
  // heartbeat is shown as editing. `makeTestMember` pins the session to the workspace it seats the
  // member in, which is what gives the principal that seat's capabilities at all - an unpinned
  // session holds none, so the clamp would fire for every seat and the first case below could
  // never pass (#6529).
  const seatedOnPage = async (role: 'admin' | 'viewer') => {
    const workspaceId = new URLSearchParams(scope).get('workspaceId')!
    const member = await makeTestMember({ workspaceId, role })
    const db = await import('@learning-hub/db')
    db.addPageWorkspaceMember({ workspaceId, principalId: member.actorId, role })
    return member
  }

  it('shows a member whose seat holds collab.edit as editing', async () => {
    const member = await seatedOnPage('admin')
    const res = await member.request(`/api/collab/presence?${scope}`, {
      method: 'POST',
      json: { pageId, deviceId: 'd1', tabId: 't1', state: 'editing' },
    })
    expect(res.status).toBe(200)
    const out = await snap()
    expect(out.participants.find((p) => p.userId === member.actorId)?.state).toBe('editing')
  })

  it('clamps a member whose seat lacks collab.edit to active', async () => {
    const member = await seatedOnPage('viewer')
    const res = await member.request(`/api/collab/presence?${scope}`, {
      method: 'POST',
      json: { pageId, deviceId: 'd1', tabId: 't1', state: 'editing' },
    })
    expect(res.status).toBe(200)
    const out = await snap()
    expect(out.participants.find((p) => p.userId === member.actorId)?.state).toBe('active')
  })
})
