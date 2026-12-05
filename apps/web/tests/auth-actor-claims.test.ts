import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-claims-')), 'db.sqlite')

// Body or query identity is a claim: it must equal the session's actor (403), and no session is 401.
const CASES = [
  [
    'POST',
    '/api/auth/sessions',
    () => import('@/server/handlers/auth/sessions/route'),
    { kind: 'browser', deviceLabel: 'x', region: 'Cairo' },
  ],
  [
    'POST',
    '/api/auth/sessions/revoke',
    () => import('@/server/handlers/auth/sessions/revoke/route'),
    { sessionId: 's' },
  ],
  [
    'POST',
    '/api/auth/sessions/revoke-others',
    () => import('@/server/handlers/auth/sessions/revoke-others/route'),
    { keepSessionId: 's' },
  ],
  [
    'POST',
    '/api/auth/sessions/persistent',
    () => import('@/server/handlers/auth/sessions/persistent/route'),
    { sessionId: 's', persistent: true },
  ],
  [
    'POST',
    '/api/api-keys',
    () => import('@/server/handlers/api-keys/route'),
    { workspaceId: 'w', label: 'k', scopes: [] },
  ],
  [
    'POST',
    '/api/automations',
    () => import('@/server/handlers/automations/route'),
    { workspaceId: 'w', rule: {} },
  ],
  [
    'POST',
    '/api/automations/from-template',
    () => import('@/server/handlers/automations/from-template/route'),
    { workspaceId: 'w', templateId: 't' },
  ],
  [
    'POST',
    '/api/api-keys/k',
    () => import('@/server/handlers/api-keys/[id]/route'),
    { workspaceId: 'w' },
    { params: Promise.resolve({ id: 'k' }) },
  ],
  [
    'POST',
    '/api/forms',
    () => import('@/server/handlers/forms/route'),
    { databaseId: 'd', workspaceId: 'w', title: 't' },
  ],
] as const

describe('the acting identity is the session', () => {
  let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
  beforeAll(async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    owner = await makeTestOwner()
  })
  for (const [method, path, load, extra, ctx] of CASES) {
    const key = path.includes('/api/forms') ? 'ownerId' : 'actorId'
    it(`${path}: no session is 401, another actor is 403`, async () => {
      const h = (await load()) as Record<string, (r: Request, c?: unknown) => Promise<Response>>
      const anon = await h[method]!(
        new Request(`http://localhost${path}`, {
          method,
          headers: { 'content-type': 'application/json', origin: 'http://localhost' },
          body: JSON.stringify({ ...extra, [key]: 'someone-else' }),
        }),
        ctx,
      )
      expect(anon.status).toBe(401)
      const forged = await h[method]!(
        owner.request(path, { method, json: { ...extra, [key]: 'someone-else' } }),
        ctx,
      )
      expect(forged.status).toBe(403)
    })
  }
})

describe('workspace-admin routes: a member row is assumed through its actor id', () => {
  it('403 for an unlinked row or another actor, and the linked owner row passes', async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    const owner = await makeTestOwner()
    const db = await import('@learning-hub/db')
    const created = db.createWorkspace({
      name: 'Claims',
      slug: `claims-${Math.random().toString(36).slice(2, 7)}`,
      creatorId: owner.actorId,
      creatorEmail: 'o@claims.test',
      creatorLanguage: 'en',
    })
    const ws = created.workspaceId
    const members = db.listMembers(ws)
    const ownerRow = members.find((m) => m.role === 'owner')!
    const { ownerActorId: _unused } = await import('./helpers/principal')
    void _unused
    db.getDb()
      .insert(db.workspaceMembers)
      .values({
        id: 'm-unlinked',
        workspaceId: ws,
        email: 'u@claims.test',
        displayName: 'U',
        role: 'editor',
        state: 'active',
      })
      .run()
    const { POST } = await import('@/server/handlers/workspaces/slug/route')
    const call = (actorId: string) =>
      POST(
        owner.request('/api/workspaces/slug', {
          method: 'POST',
          json: { workspaceId: ws, actorId, newSlug: 'claims-new-slug' },
        }),
      )
    expect((await call('m-unlinked')).status).toBe(403)
    const linked = await call(ownerRow.id)
    expect(linked.status).not.toBe(403)
    expect(linked.status).not.toBe(401)
    // the row that exists only for another actor
    db.getDb()
      .insert(db.workspaceMembers)
      .values({
        id: 'm-other',
        workspaceId: ws,
        email: 'x@claims.test',
        displayName: 'X',
        role: 'owner',
        state: 'active',
        actorId: 'someone-else',
      })
      .run()
    expect((await call('m-other')).status).toBe(403)
    const anon = await POST(
      new Request('http://localhost/api/workspaces/slug', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost' },
        body: JSON.stringify({ workspaceId: ws, actorId: ownerRow.id, newSlug: 'x-new-slug' }),
      }),
    )
    expect(anon.status).toBe(401)
  })
})

describe('ownership transfer needs a linked target', () => {
  it('400 when the new owner row has no actor id, and nothing changes', async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    const owner = await makeTestOwner()
    const db = await import('@learning-hub/db')
    const created = db.createWorkspace({
      name: 'Transfer',
      slug: `transfer-${Math.random().toString(36).slice(2, 7)}`,
      creatorId: owner.actorId,
      creatorEmail: 'o@transfer.test',
      creatorLanguage: 'en',
    })
    const ws = created.workspaceId
    const ownerRow = db.listMembers(ws).find((m) => m.role === 'owner')!
    db.getDb()
      .insert(db.workspaceMembers)
      .values({
        id: 'm-target',
        workspaceId: ws,
        email: 't@transfer.test',
        displayName: 'T',
        role: 'editor',
        state: 'active',
      })
      .run()
    const { POST } = await import('@/server/handlers/admin/ownership/transfer/route')
    const res = await POST(
      owner.request('/api/admin/ownership/transfer', {
        method: 'POST',
        json: {
          workspaceId: ws,
          actorId: ownerRow.id,
          newOwnerId: 'm-target',
          oldOwnerNewRole: 'admin',
        },
      }),
    )
    expect(res.status).toBe(400)
    expect(db.listMembers(ws).find((m) => m.id === ownerRow.id)?.role).toBe('owner')
  })
})
