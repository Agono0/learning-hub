/** /api/workspaces/plan-requests (+approve, decline) against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb, workspaceMembers, workspaces } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-planreq-')), 'api.db')

type Handler = (req: Request) => Promise<Response>
let owner: TestOwner
let list: Handler
let ask: Handler
let approve: Handler
let decline: Handler

beforeAll(async () => {
  owner = await makeTestOwner()
  const root = await import('@/server/handlers/workspaces/plan-requests/route')
  const ap = await import('@/server/handlers/workspaces/plan-requests/approve/route')
  const de = await import('@/server/handlers/workspaces/plan-requests/decline/route')
  list = root.GET
  ask = root.POST
  approve = ap.POST
  decline = de.POST
  const db = getDb()
  const now = new Date().toISOString()
  db.insert(workspaces)
    .values({
      id: 'w1',
      name: 'W',
      slug: 'w1',
      planId: 'free',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: now,
    })
    .run()
  // The verified session's id is the member id: the owner is the owner member of this workspace.
  db.insert(workspaceMembers)
    .values({
      id: owner.actorId,
      workspaceId: 'w1',
      email: 'o@x.test',
      displayName: 'O',
      role: 'owner',
      state: 'active',
      joinedAt: now,
    })
    .run()
})

const body = {
  workspaceId: 'w1',
  limitKey: 'hosted_storage_bytes',
  reason: 'need space',
  planTo: 'paid',
}
const post = (path: string, json: unknown) => owner.request(path, { method: 'POST', json })
const anon = (path: string, method = 'GET', json?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: json === undefined ? undefined : JSON.stringify(json),
  })

describe('owner-session header tests (requirePrincipal first)', () => {
  it('answers 401 for every route without credentials', async () => {
    expect((await list(anon('/api/workspaces/plan-requests?workspaceId=w1'))).status).toBe(401)
    expect((await ask(anon('/api/workspaces/plan-requests', 'POST', body))).status).toBe(401)
    expect((await approve(anon('/api/workspaces/plan-requests/approve', 'POST', {}))).status).toBe(
      401,
    )
    expect((await decline(anon('/api/workspaces/plan-requests/decline', 'POST', {}))).status).toBe(
      401,
    )
  })
})

describe('/api/workspaces/plan-requests', () => {
  it('asks as the session member, ignoring any client-supplied identity', async () => {
    const res = await ask(
      post('/api/workspaces/plan-requests', { ...body, memberId: 'someone-else', actorId: 'x' }),
    )
    expect(res.status).toBe(201)
    const json = (await res.json()) as {
      request: { memberId: string; id: string }
      notice: { text: string }
    }
    expect(json.request.memberId).toBe(owner.actorId)
    expect(json.notice.text).toMatch(/owner decides/)
  })

  it('updates the open ask instead of adding a second', async () => {
    const res = await ask(post('/api/workspaces/plan-requests', { ...body, reason: 'more space' }))
    expect(res.status).toBe(200)
    const out = (await (
      await list(owner.request('/api/workspaces/plan-requests?workspaceId=w1'))
    ).json()) as {
      requests: { reason: string }[]
    }
    expect(out.requests).toHaveLength(1)
    expect(out.requests[0]!.reason).toBe('more space')
  })

  it('declines with a note, refuses a decline without one, then refuses a second decision', async () => {
    const out = (await (
      await list(owner.request('/api/workspaces/plan-requests?workspaceId=w1'))
    ).json()) as {
      requests: { id: string }[]
    }
    const requestId = out.requests[0]!.id
    expect(
      (
        await decline(
          post('/api/workspaces/plan-requests/decline', { workspaceId: 'w1', requestId }),
        )
      ).status,
    ).toBe(400)
    const ok = await decline(
      post('/api/workspaces/plan-requests/decline', {
        workspaceId: 'w1',
        requestId,
        note: 'later',
      }),
    )
    expect(ok.status).toBe(200)
    expect(
      (
        await approve(
          post('/api/workspaces/plan-requests/approve', { workspaceId: 'w1', requestId }),
        )
      ).status,
    ).toBe(400)
  })

  it('refuses a caller who is not a member of the workspace', async () => {
    const res = await ask(post('/api/workspaces/plan-requests', { ...body, workspaceId: 'nope' }))
    expect(res.status).toBe(400)
  })
})
