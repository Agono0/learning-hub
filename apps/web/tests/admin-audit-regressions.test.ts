import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { hashSessionToken } from '@learning-hub/core/auth/index'
import { makeTestOwner, ownerHeaders } from './helpers/principal'
import { keyWorkspace, mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'audit-admin-')), 'test.db')
// The restricted credential is real: #4861 replaced the `principalLookup` mock seam with a minted API
// key, because a mocked lookup proves only that the mock was reached. `mintRestrictedKey` writes a
// key row with the scopes named below, and `authenticateKey`, `resolvePrincipal` and `hasCapability`
// run for real - which is what makes a 403 here mean the handler's gate refused.
let store: typeof import('@learning-hub/db')
let deletion: typeof import('@/server/handlers/admin/workspace/delete/route')
let roles: typeof import('@/server/handlers/admin/roles/route')
let settings: typeof import('@/server/handlers/admin/settings/route')
let workspaceId: string
let actorId: string
let memberId: string
let key: RestrictedKey
beforeAll(async () => {
  store = await import('@learning-hub/db')
  const owner = await makeTestOwner()
  actorId = owner.actorId
  // `keyWorkspace` creates the workspace with a slug scoped to this process, so the name the delete
  // route is asked to type stays 'Regression workspace' without the slug colliding with a redirect
  // row another run left in this database (isSlugAvailable refuses a slug a live redirect holds).
  workspaceId = keyWorkspace(owner, 'Regression workspace')
  // `deck:read` grants no danger capability, which is the refusal this file asserts.
  key = mintRestrictedKey(owner, { scopes: ['deck:read'], workspaceId, origin: 'http://localhost' })
  memberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  const now = new Date().toISOString()
  store
    .getDb()
    .insert(store.userSessions)
    .values({
      id: 'audit-member-session',
      actorId: 'audit-member',
      kind: 'browser',
      deviceLabel: 'test',
      createdAt: now,
      lastSeenAt: now,
      absoluteExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      workspaceId,
      tokenHash: hashSessionToken(`lhs_${'m'.repeat(43)}`),
    })
    .run()
  deletion = await import('@/server/handlers/admin/workspace/delete/route')
  roles = await import('@/server/handlers/admin/roles/route')
  settings = await import('@/server/handlers/admin/settings/route')
})
const request = (path: string, method: string, body?: unknown, owner = false) =>
  new Request('http://localhost' + path, {
    method,
    headers: {
      ...(owner ? ownerHeaders() : key.headers),
      'content-type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

describe('restricted credentials on destructive routes (#3196 lead 1)', () => {
  it('refuses scheduling and reading a pending deletion without the danger capability', async () => {
    for (const [method, response] of [
      [
        'GET',
        await deletion.GET(
          request('/api/admin/workspace/delete?workspaceId=' + workspaceId, 'GET'),
        ),
      ],
      [
        'POST',
        await deletion.POST(
          request('/api/admin/workspace/delete', 'POST', {
            workspaceId,
            actorId: memberId,
            typedName: 'Regression workspace',
          }),
        ),
      ],
    ] as const) {
      expect(response.status, method).toBe(403)
      expect(await response.json()).toMatchObject({ code: 'capability_missing' })
    }
    expect(store.pendingWorkspaceDeletion(workspaceId)).toBeNull()
  })
  it('admits the owner to read and schedule deletion', async () => {
    expect(
      (
        await deletion.GET(
          request('/api/admin/workspace/delete?workspaceId=' + workspaceId, 'GET', undefined, true),
        )
      ).status,
    ).toBe(200)
    const result = await deletion.POST(
      request(
        '/api/admin/workspace/delete',
        'POST',
        { workspaceId, actorId: memberId, typedName: 'Regression workspace' },
        true,
      ),
    )
    expect(result.status).toBe(200)
    expect(store.pendingWorkspaceDeletion(workspaceId)).not.toBeNull()
  })
})

describe('admin reads consult workspace membership (#3196 lead 2)', () => {
  it('refuses a real owner session for a missing workspace and admits one for an existing workspace', async () => {
    for (const [path, handler] of [
      ['roles', roles.GET],
      ['settings', settings.GET],
    ] as const) {
      const denied = await handler(
        request('/api/admin/' + path + '?workspaceId=missing-workspace', 'GET', undefined, true),
      )
      expect(denied.status, path).toBe(403)
      expect(await denied.json()).toMatchObject({ code: 'wrong_workspace' })
      const admitted = await handler(
        request('/api/admin/' + path + '?workspaceId=' + workspaceId, 'GET', undefined, true),
      )
      expect(admitted.status, path).toBe(200)
    }
  })
  it('refuses a non-owner session before either admin read can expose workspace data', async () => {
    for (const [path, handler] of [
      ['roles', roles.GET],
      ['settings', settings.GET],
    ] as const) {
      const response = await handler(
        new Request('http://localhost/api/admin/' + path + '?workspaceId=' + workspaceId, {
          headers: { cookie: `lh_session=lhs_${'m'.repeat(43)}`, host: 'localhost' },
        }),
      )
      expect(response.status).toBe(403)
      expect(await response.json()).toMatchObject({ code: 'not_owner' })
    }
  })
})
