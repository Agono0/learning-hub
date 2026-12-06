import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { hashSessionToken } from '@learning-hub/core/auth/index'
import { makeTestOwner, ownerHeaders } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

const key = vi.hoisted(() => ({ workspaceId: 'ws-test' }))

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'audit-admin-')), 'test.db')
vi.mock('@learning-hub/db', async (original) => {
  const real = await original<typeof import('@learning-hub/db')>()
  return {
    ...real,
    principalLookup: () => {
      const lookup = real.principalLookup()
      return {
        ...restrictedPrincipalLookup(lookup, {
          scopes: ['deck:read'],
          workspaceId: key.workspaceId,
        }),
        actorOwnsOrBelongs: lookup.actorOwnsOrBelongs,
      }
    },
  }
})
let store: typeof import('@learning-hub/db')
let deletion: typeof import('@/server/handlers/admin/workspace/delete/route')
let roles: typeof import('@/server/handlers/admin/roles/route')
let settings: typeof import('@/server/handlers/admin/settings/route')
let workspaceId: string
let actorId: string
let memberId: string
beforeAll(async () => {
  store = await import('@learning-hub/db')
  const owner = await makeTestOwner()
  actorId = owner.actorId
  workspaceId = store.createWorkspace({
    name: 'Regression workspace',
    creatorId: actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  key.workspaceId = workspaceId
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
      ...(owner ? ownerHeaders() : restrictedBearerHeaders('http://localhost')),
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
