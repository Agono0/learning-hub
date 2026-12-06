/**
 * Plans and usage API tests (bundle 9 slice 9e, spec 15.2 ENT-002/005/006 and
 * 15.3 USE-001/004).
 *
 * Drives the real handlers against a temp SQLite database, the same pattern as
 * notes-transfer-api.test.ts: the limit table read, current-plan resolution,
 * the trial flow (first start, refusal of a second, support override) and the
 * usage overview with its timezone handling.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { automationsRepo } from '@learning-hub/db'
import { ownerInit } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-plans-usage-')), 'plans.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  limits: typeof import('@/server/handlers/plans/limits/route')
  current: typeof import('@/server/handlers/plans/current/route')
  trial: typeof import('@/server/handlers/plans/trial/route')
  seats: typeof import('@/server/handlers/plans/seats/route')
  usage: typeof import('@/server/handlers/usage/route')
}

let H: Handlers

beforeAll(async () => {
  H = {
    limits: await import('@/server/handlers/plans/limits/route'),
    current: await import('@/server/handlers/plans/current/route'),
    trial: await import('@/server/handlers/plans/trial/route'),
    seats: await import('@/server/handlers/plans/seats/route'),
    usage: await import('@/server/handlers/usage/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

describe('GET /api/plans/limits', () => {
  it('returns the versioned table with the sentinel serialized, never null', async () => {
    const res = await H.limits.GET(new Request(url('/api/plans/limits'), ownerInit()))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(typeof body.version).toBe('number')
    const limits = body.limits as { key: string; free: unknown; paid: unknown }[]
    const pages = limits.find((limit) => limit.key === 'published_pages')
    expect(pages?.paid).toBe('unlimited')
    expect(JSON.stringify(body)).toContain('"unlimited"')
  })
})

describe('GET /api/plans/current', () => {
  it('resolves a fresh local workspace to the free plan with local defaults', async () => {
    const res = await H.current.GET(new Request(url('/api/plans/current'), ownerInit()))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.plan).toBe('free')
    expect(body.source).toBe('local-default')
    const features = body.features as Record<string, boolean>
    expect(features.hosted_ai).toBe(false)
  })
})

describe('POST /api/plans/trial', () => {
  it('starts a first trial and refuses a second without a support override', async () => {
    const first = await H.trial.POST(new Request(url('/api/plans/trial'), ownerInit(post({}))))
    expect(first.status).toBe(200)
    const started = await readJson(first)
    expect(typeof started.expiresAt).toBe('string')
    const trialFeatures = started.features as string[]
    expect([...trialFeatures].sort()).toEqual(['hosted_ai', 'hosted_publish', 'hosted_sync'])

    // The trial now shows up in the current plan read.
    const current = await H.current.GET(new Request(url('/api/plans/current'), ownerInit()))
    const currentBody = await readJson(current)
    const features = currentBody.features as Record<string, boolean>
    expect(features.hosted_ai).toBe(true)

    const second = await H.trial.POST(new Request(url('/api/plans/trial'), ownerInit(post({}))))
    expect(second.status).toBe(409)
    const refused = await readJson(second)
    expect(String(refused.error)).toContain('trial')

    // A support override names its author and reason.
    const override = await H.trial.POST(
      new Request(
        url('/api/plans/trial'),
        ownerInit(
          post({ supportOverride: { author: 'support@example.com', reason: 'outage apology' } }),
        ),
      ),
    )
    expect(override.status).toBe(200)
  })
})

describe('GET /api/usage', () => {
  it('returns one row per metered limit, UTC by default, no trial_days', async () => {
    const res = await H.usage.GET(new Request(url('/api/usage'), ownerInit()))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.timeZone).toBe('UTC')
    const meters = body.meters as { limitKey: string; measured: boolean }[]
    expect(meters.length).toBeGreaterThanOrEqual(4)
    expect(meters.some((meter) => meter.limitKey === 'trial_days')).toBe(false)
    // Every meter that still reads the meter table is unmeasured on a fresh database. The
    // automation meter is the exception: it reads the engine's run rows, so it is measured (#2890).
    expect(
      meters
        .filter((meter) => meter.limitKey !== 'automation_runs_monthly')
        .every((meter) => meter.measured === false),
    ).toBe(true)
  })

  it('reports the automation run meter from the engine runs, not the empty meter table (#2890)', async () => {
    const workspaceId = 'local'
    const rule = automationsRepo.createRule({
      workspaceId,
      ownerId: 'u',
      draft: {
        name: 'usage-meter',
        trigger: { type: 'event', event: 'quest.completed' },
        conditions: [],
        actions: [{ type: 'send_notification', params: { title: 'usage-meter' } }],
      },
    })
    for (const sourceId of ['s1', 's2', 's3'])
      automationsRepo.recordSkippedRun({ ruleId: rule.id, workspaceId, sourceId })

    const res = await H.usage.GET(new Request(url('/api/usage'), ownerInit()))
    expect(res.status).toBe(200)
    const meters = (await readJson(res)).meters as {
      limitKey: string
      measured: boolean
      value: number | null
    }[]
    expect(meters.find((meter) => meter.limitKey === 'automation_runs_monthly')).toMatchObject({
      measured: true,
      value: 3,
    })
  })

  it('accepts an IANA timezone and rejects a bogus one (rule 10)', async () => {
    const cairo = await H.usage.GET(new Request(url('/api/usage?tz=Africa/Cairo'), ownerInit()))
    expect(cairo.status).toBe(200)
    expect((await readJson(cairo)).timeZone).toBe('Africa/Cairo')

    const bad = await H.usage.GET(new Request(url('/api/usage?tz=not/a-zone'), ownerInit()))
    expect(bad.status).toBe(400)
  })
})

describe('the automation meter reads the engine, not the meter table (#2890)', () => {
  const meterWorkspace = 'w-automation-meter'
  const seedRuns = (workspaceId: string, count: number): void => {
    const rule = automationsRepo.createRule({
      workspaceId,
      ownerId: 'u',
      draft: {
        name: `meter-${workspaceId}-${count}`,
        trigger: { type: 'event', event: 'quest.completed' },
        conditions: [],
        actions: [{ type: 'send_notification', params: { title: 'meter' } }],
      },
    })
    for (let i = 0; i < count; i += 1)
      automationsRepo.recordSkippedRun({ ruleId: rule.id, workspaceId, sourceId: `s${i}` })
  }

  it('usage-readings reports the engine count for the automation key', async () => {
    const readings = await import('@/server/usage-readings')
    const db = await import('@learning-hub/db')
    const now = new Date().toISOString()
    const quota = db.workspaceRunQuota('local', Date.parse(now))
    // Count before seeding, so the assertion is a delta and does not rest on what the /api/usage
    // case above left in this same default workspace.
    const before = db.automationsRepo.countRunsSince('local', Date.parse(quota.periodStart))
    seedRuns('local', 2)
    const engine = db.automationsRepo.countRunsSince('local', Date.parse(quota.periodStart))
    // The meter table holds no row for this key; the only count that exists is the run rows.
    // `readMeter` answers null, not undefined, when the window has no row.
    expect(
      db.readMeter({ limitKey: 'automation_runs_monthly', windowStart: quota.periodStart }),
    ).toBeNull()
    expect(engine).toBe(before + 2)
    expect(readings.currentUsageByLimit('UTC', now).automation_runs_monthly).toBe(engine)
  })

  it('limit-warnings warns from the engine count, under and past the threshold', async () => {
    const warnings = await import('@/server/limit-warnings')
    seatWorkspace(meterWorkspace)
    const now = new Date().toISOString()
    seedRuns(meterWorkspace, 3)
    const under = warnings.readLimitWarnings({ workspaceId: meterWorkspace, tz: 'UTC', now })
    // Every meter that can be measured comes back as a row with its state, warning or not.
    expect(under.find((row) => row.limitKey === 'automation_runs_monthly')?.state).toBe('ok')

    seedRuns(meterWorkspace, 90)
    const over = warnings.readLimitWarnings({ workspaceId: meterWorkspace, tz: 'UTC', now })
    const row = over.find((entry) => entry.limitKey === 'automation_runs_monthly')
    expect(row).toMatchObject({ state: 'approaching', limit: 100 })
    expect(row?.used).toBe(93)
  })

  it('the admin health summary lists the automation meter at its engine count', async () => {
    const admin = await import('@/server/admin-console')
    // Its own workspace and its own count, so the case does not rest on what the cases above seeded.
    const healthWorkspace = 'w-automation-health'
    seatWorkspace(healthWorkspace)
    const now = new Date().toISOString()
    seedRuns(healthWorkspace, 103)
    const health = admin.adminReadings({ workspaceId: healthWorkspace, tz: 'UTC', now })
    const row = (health.details.meters ?? []).find(
      (meter) => meter.limitKey === 'automation_runs_monthly',
    )
    expect(row).toMatchObject({ limitKey: 'automation_runs_monthly', limit: 100 })
    expect(row?.value).toBe(103)
  })
})

describe('GET /api/plans/seats', () => {
  it('counts the local owner as the only seat until membership exists (ENT-004)', async () => {
    const res = await H.seats.GET(new Request(url('/api/plans/seats'), ownerInit()))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.count).toBe(1)
    expect(body.scope).toBe('local-owner-only')
  })
})
