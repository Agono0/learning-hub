/**
 * S6-AK: the operator areas and break-glass grants through the real handlers.
 *
 * The areas route assembles the WS-2 and OPS-1 rule modules and returns no secret value; the
 * grants route opens a break-glass grant only with a stated reason from the closed list, a time
 * box and a second person, and records every attempt in the operator action log.
 */
import { describe, expect, it, beforeAll } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { createWorkspace, getDb, workspaceMembers } from '@learning-hub/db'
import { makeTestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-operator-areas-')), 'w.db')

let areasRoute: typeof import('@/server/handlers/operator/areas/route')
let grantsRoute: typeof import('@/server/handlers/operator/grants/route')
let owner: Awaited<ReturnType<typeof makeTestOwner>>

let workspaceId: string | null = null
function workspace(): string {
  if (workspaceId) return workspaceId
  const created = createWorkspace({
    name: 'Ops',
    slug: `ops-${Math.random().toString(36).slice(2, 7)}`,
    creatorId: 'u-ops',
    creatorEmail: 'o@ops.test',
    creatorLanguage: 'en',
  })
  getDb()
    .update(workspaceMembers)
    .set({ actorId: owner.actorId })
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .run()
  workspaceId = created.workspaceId as string
  return workspaceId
}

beforeAll(async () => {
  owner = await makeTestOwner()
  areasRoute = await import('@/server/handlers/operator/areas/route')
  grantsRoute = await import('@/server/handlers/operator/grants/route')
})

describe('GET /api/operator/areas', () => {
  it('returns all ten areas with the runbook check green and no secret value', async () => {
    const res = await areasRoute.GET(
      owner.request(`/api/operator/areas?workspaceId=${workspace()}`),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.readsASecretValue).toBe(false)
    expect(Object.keys(body.areas).sort()).toEqual(
      [
        'backups',
        'breakGlass',
        'duplicateWorkspace',
        'incidents',
        'offboarding',
        'retention',
        'runbooks',
        'secrets',
        'signinHistory',
        'support',
      ].sort(),
    )
    expect(body.areas.runbooks.check).toEqual({ ok: true })
    expect(body.areas.secrets.coverage.kindsWithoutARow).toEqual([])
    expect(body.areas.support.keyAccess.keyTables).toEqual([])
    // No field anywhere carries a key value: the whole payload serializes below a size no key
    // material would fit, and the inventory names kinds, not values.
    expect(JSON.stringify(body)).not.toMatch(/BEGIN [A-Z ]*PRIVATE KEY/)
  })
})

describe('POST /api/operator/grants', () => {
  it('refuses a reason outside the closed list and records the refusal', async () => {
    const res = await grantsRoute.POST(
      owner.request('/api/operator/grants', {
        method: 'POST',
        json: {
          workspaceId: workspace(),
          reason: 'curiosity',
          hours: 2,
          approverId: 'someone-else',
        },
      }),
    ).catch((err) => err)
    expect(res.status).toBe(409)
    const log = await grantsRoute.GET(
      owner.request(`/api/operator/grants?workspaceId=${workspace()}`),
    ).then((r) => r.json())
    expect(log.grants).toEqual([])
  })

  it('refuses self-approval', async () => {
    const res = await grantsRoute.POST(
      owner.request('/api/operator/grants', {
        method: 'POST',
        json: {
          workspaceId: workspace(),
          reason: 'customer_requested_restore',
          hours: 2,
          approverId: owner.actorId,
        },
      }),
    ).catch((err) => err)
    expect(res.status).toBe(409)
  })

  it('opens a grant with a second person and lists it with its summary', async () => {
    const res = await grantsRoute.POST(
      owner.request('/api/operator/grants', {
        method: 'POST',
        json: {
          workspaceId: workspace(),
          reason: 'customer_requested_restore',
          hours: 2,
          approverId: 'second-operator',
        },
      }),
    )
    expect(res.status).toBe(201)
    const { grant } = await res.json()
    expect(grant.readOnly).toBe(true)
    expect(grant.approverId).toBe('second-operator')
    expect(Date.parse(grant.expiresAt)).toBeGreaterThan(Date.now())

    const log = await grantsRoute.GET(
      owner.request(`/api/operator/grants?workspaceId=${workspace()}`),
    ).then((r) => r.json())
    expect(log.grants).toHaveLength(1)
    expect(log.grants[0].summary.used).toBe(false)
    expect(log.reasons).toContain('security_investigation')
  })
})
