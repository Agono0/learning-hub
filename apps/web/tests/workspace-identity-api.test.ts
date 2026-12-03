/** /api/workspaces/identity against an isolated temp database. CI only. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb, workspaceAuditLog, workspaceMembers, workspaces } from '@learning-hub/db'
import { eq } from 'drizzle-orm'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ident-')), 'api.db')

let owner: TestOwner
let route: typeof import('@/server/handlers/workspaces/identity/route')

beforeAll(async () => {
  owner = await makeTestOwner()
  route = await import('@/server/handlers/workspaces/identity/route')
  const db = getDb()
  const now = new Date().toISOString()
  db.insert(workspaces)
    .values({
      id: 'w1',
      name: 'Trial Month',
      slug: 'trial-month',
      planId: 'free',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: now,
    })
    .run()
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

const patch = (name: string, extra: Record<string, unknown> = {}) =>
  owner.request('/api/workspaces/identity', {
    method: 'PATCH',
    json: { workspaceId: 'w1', name, ...extra },
  })

describe('/api/workspaces/identity', () => {
  it('answers 401 without credentials on both verbs', async () => {
    expect(
      (await route.GET(new Request('http://localhost/api/workspaces/identity?workspaceId=w1')))
        .status,
    ).toBe(401)
    expect(
      (
        await route.PATCH(
          new Request('http://localhost/api/workspaces/identity', {
            method: 'PATCH',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ workspaceId: 'w1', name: 'X' }),
          }),
        )
      ).status,
    ).toBe(401)
  })

  it('shows the name, the slug and the generated mark', async () => {
    const res = await route.GET(owner.request('/api/workspaces/identity?workspaceId=w1'))
    const json = (await res.json()) as {
      identity: { displayName: string; slug: string; iconId: null; mark: { text: string } }
    }
    expect(json.identity).toMatchObject({
      displayName: 'Trial Month',
      slug: 'trial-month',
      iconId: null,
      mark: { text: 'TM' },
    })
  })

  it('renames as the session member, leaves the slug alone and audits once', async () => {
    const res = await route.PATCH(patch('Acme Lab', { actorId: 'someone-else' }))
    expect(res.status).toBe(200)
    const json = (await res.json()) as { changed: boolean; identity: { slug: string } }
    expect(json.changed).toBe(true)
    expect(json.identity.slug).toBe('trial-month')
    const db = getDb()
    expect(db.select().from(workspaces).where(eq(workspaces.id, 'w1')).get()?.slug).toBe(
      'trial-month',
    )
    const audit = db
      .select()
      .from(workspaceAuditLog)
      .where(eq(workspaceAuditLog.action, 'workspace.identity.changed'))
      .all()
    expect(audit).toHaveLength(1)
    expect(audit[0]).toMatchObject({
      actor: owner.actorId,
      oldValue: { displayName: 'Trial Month' },
      newValue: { displayName: 'Acme Lab' },
    })
  })

  it('writes nothing for the same name and refuses a bad name', async () => {
    const same = (await (await route.PATCH(patch('Acme Lab'))).json()) as { changed: boolean }
    expect(same.changed).toBe(false)
    expect((await route.PATCH(patch('   '))).status).toBe(400)
    expect((await route.PATCH(patch('a\u202Eb'))).status).toBe(400)
    const n = getDb()
      .select()
      .from(workspaceAuditLog)
      .where(eq(workspaceAuditLog.action, 'workspace.identity.changed'))
      .all().length
    expect(n).toBe(1)
  })

  it('refuses a workspace the session is not a member of', async () => {
    expect(
      (await route.GET(owner.request('/api/workspaces/identity?workspaceId=other'))).status,
    ).toBe(400)
  })
})
