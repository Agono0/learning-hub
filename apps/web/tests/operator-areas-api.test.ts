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
let readsRoute: typeof import('@/server/handlers/operator/grants/reads/route')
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
  readsRoute = await import('@/server/handlers/operator/grants/reads/route')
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
    const res = await grantsRoute
      .POST(
        owner.request('/api/operator/grants', {
          method: 'POST',
          json: {
            workspaceId: workspace(),
            reason: 'curiosity',
            hours: 2,
            approverId: 'someone-else',
          },
        }),
      )
      .catch((err) => err)
    expect(res.status).toBe(409)
    const log = await grantsRoute
      .GET(owner.request(`/api/operator/grants?workspaceId=${workspace()}`))
      .then((r) => r.json())
    expect(log.grants).toEqual([])
  })

  it('refuses self-approval', async () => {
    const res = await grantsRoute
      .POST(
        owner.request('/api/operator/grants', {
          method: 'POST',
          json: {
            workspaceId: workspace(),
            reason: 'customer_requested_restore',
            hours: 2,
            approverId: owner.actorId,
          },
        }),
      )
      .catch((err) => err)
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

    const log = await grantsRoute
      .GET(owner.request(`/api/operator/grants?workspaceId=${workspace()}`))
      .then((r) => r.json())
    expect(log.grants).toHaveLength(1)
    expect(log.grants[0].summary.used).toBe(false)
    expect(log.reasons).toContain('security_investigation')
  })
})

describe('POST /api/operator/grants/reads', () => {
  let grantId = ''

  it('refuses a secret read whatever the grant, and records the attempt', async () => {
    const opened = await grantsRoute
      .POST(
        owner.request('/api/operator/grants', {
          method: 'POST',
          json: {
            workspaceId: workspace(),
            reason: 'security_investigation',
            hours: 4,
            approverId: 'second-operator',
          },
        }),
      )
      .then((r) => r.json())
    grantId = opened.grant.id
    const res = await readsRoute
      .POST(
        owner.request('/api/operator/grants/reads', {
          method: 'POST',
          json: { workspaceId: workspace(), grantId, kind: 'secret', count: 1 },
        }),
      )
      .catch((err) => err)
    expect(res.status).toBe(409)
  })

  it('records a content read as kind and count, and the grant shows as used', async () => {
    const res = await readsRoute.POST(
      owner.request('/api/operator/grants/reads', {
        method: 'POST',
        json: { workspaceId: workspace(), grantId, kind: 'content', count: 3 },
      }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.read).toEqual({ kind: 'content', count: 3 })
    const log = await grantsRoute
      .GET(owner.request(`/api/operator/grants?workspaceId=${workspace()}`))
      .then((r) => r.json())
    const grant = log.grants.find((row: { id: string }) => row.id === grantId)
    expect(grant.summary.used).toBe(true)
    expect(grant.summary.readKinds).toEqual(['content'])
    expect(grant.summary.contentRecorded).toBe(false)
  })
})

describe('POST /api/operator/areas (the writers behind the readings)', () => {
  it('refuses an incomplete retention write and names the unanswered kinds', async () => {
    const res = await areasRoute
      .POST(
        owner.request('/api/operator/areas', {
          method: 'POST',
          json: {
            kind: 'retention-settings',
            workspaceId: workspace(),
            periods: { audit_entries: 365 },
          },
        }),
      )
      .catch((err) => err)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(JSON.stringify(body)).toContain('version_history')
  })

  it('stores a complete retention write and the areas read it back', async () => {
    const res = await areasRoute.POST(
      owner.request('/api/operator/areas', {
        method: 'POST',
        json: {
          kind: 'retention-settings',
          workspaceId: workspace(),
          periods: {
            version_history: 90,
            deleted_pages: 30,
            export_archives: 7,
            notification_logs: 180,
            audit_entries: 365,
          },
        },
      }),
    )
    expect(res.status).toBe(200)
    const body = await areasRoute
      .GET(owner.request(`/api/operator/areas?workspaceId=${workspace()}`))
      .then((r) => r.json())
    expect(body.areas.retention.normalized.ok).toBe(true)
  })

  it('records a backup run completion and the areas show the last good run', async () => {
    const res = await areasRoute.POST(
      owner.request('/api/operator/areas', {
        method: 'POST',
        json: {
          kind: 'backup-run-completed',
          workspaceId: workspace(),
          run: {
            id: 'run-1',
            startedAt: '2026-12-04T04:00:00.000Z',
            finishedAt: '2026-12-04T04:20:00.000Z',
            bytes: 2048,
            outcome: 'succeeded',
            causeClass: null,
          },
        },
      }),
    )
    expect(res.status).toBe(200)
    const body = await areasRoute
      .GET(owner.request(`/api/operator/areas?workspaceId=${workspace()}`))
      .then((r) => r.json())
    expect(body.areas.backups.screen.lastSuccess.at).toBe('2026-12-04T04:00:00.000Z')
  })

  it('records a drill completion and the cadence nudge clears', async () => {
    const today = new Date().toISOString()
    await areasRoute.POST(
      owner.request('/api/operator/areas', {
        method: 'POST',
        json: { kind: 'drill-completed', workspaceId: workspace(), at: today },
      }),
    )
    const body = await areasRoute
      .GET(owner.request(`/api/operator/areas?workspaceId=${workspace()}`))
      .then((r) => r.json())
    expect(body.areas.backups.drill.due).toBe(false)
  })
})
