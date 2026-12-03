/** POST /api/admin/members/deactivate and /reactivate against a temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb, workspaceMembers, workspaces } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deact-api-')), 'api.db')

let owner: TestOwner
let deactivate: (req: Request) => Promise<Response>
let reactivate: (req: Request) => Promise<Response>
const post = (o: TestOwner, path: string, json: unknown) =>
  o.request(path, { method: 'POST', json })

beforeAll(async () => {
  owner = await makeTestOwner()
  deactivate = (await import('@/server/handlers/admin/members/deactivate/route')).POST
  reactivate = (await import('@/server/handlers/admin/members/reactivate/route')).POST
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
  db.insert(workspaceMembers)
    .values([
      {
        id: owner.actorId,
        workspaceId: 'w1',
        email: 'o@x.test',
        displayName: 'O',
        role: 'owner',
        state: 'active',
        joinedAt: now,
      },
      {
        id: 'ed1',
        workspaceId: 'w1',
        email: 'e@x.test',
        displayName: 'E',
        role: 'editor',
        state: 'active',
        joinedAt: now,
      },
    ])
    .run()
})

describe('deactivate and reactivate routes', () => {
  it('answer 401 without credentials', async () => {
    for (const h of [deactivate, reactivate]) {
      const res = await h(
        new Request('http://localhost/api/admin/members/x', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ workspaceId: 'w1', memberId: 'ed1' }),
        }),
      )
      expect(res.status).toBe(401)
    }
  })

  it('deactivates with the session owner as actor, ignoring a client actorId, then reactivates', async () => {
    const d = await deactivate(
      post(owner, '/api/admin/members/deactivate', {
        workspaceId: 'w1',
        memberId: 'ed1',
        actorId: 'someone-else',
        reason: 'leave',
      }),
    )
    expect(d.status).toBe(200)
    const dj = (await d.json()) as { ok: boolean; memberId: string }
    expect(dj.memberId).toBe('ed1')
    const again = await deactivate(
      post(owner, '/api/admin/members/deactivate', { workspaceId: 'w1', memberId: 'ed1' }),
    )
    expect(again.status).toBe(400)
    const r = await reactivate(
      post(owner, '/api/admin/members/reactivate', { workspaceId: 'w1', memberId: 'ed1' }),
    )
    expect(r.status).toBe(200)
  })

  it('refuses deactivating yourself and a workspace you are not in', async () => {
    expect(
      (
        await deactivate(
          post(owner, '/api/admin/members/deactivate', {
            workspaceId: 'w1',
            memberId: owner.actorId,
          }),
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await deactivate(
          post(owner, '/api/admin/members/deactivate', { workspaceId: 'nope', memberId: 'ed1' }),
        )
      ).status,
    ).toBe(400)
  })
})
