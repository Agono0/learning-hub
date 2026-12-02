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
import { ownerInit } from './helpers/principal'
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
    expect(meters.every((meter) => meter.measured === false)).toBe(true)
  })

  it('accepts an IANA timezone and rejects a bogus one (rule 10)', async () => {
    const cairo = await H.usage.GET(new Request(url('/api/usage?tz=Africa/Cairo'), ownerInit()))
    expect(cairo.status).toBe(200)
    expect((await readJson(cairo)).timeZone).toBe('Africa/Cairo')

    const bad = await H.usage.GET(new Request(url('/api/usage?tz=not/a-zone'), ownerInit()))
    expect(bad.status).toBe(400)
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
