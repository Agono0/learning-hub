/**
 * Plan lifecycle API tests (bundle 9 slice 9f, spec 15.10 LIM-001, 15.15
 * DGL-001/003, 15.24 LMT-001/002).
 *
 * Drives the real handlers against a temp SQLite database, the same pattern
 * as plans-usage-api.test.ts: the limit history read, the computed
 * over-limit state, the downgrade preview, and the warning fire/dismiss
 * flow wired through the metering path.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerInit } from './helpers/principal'
import { OwnerRequest as Request } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-plan-lifecycle-')), 'lifecycle.db')
process.env.LEARNING_HUB_DB = tempDbFile

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  history: typeof import('@/server/handlers/plans/limits/history/route')
  overLimit: typeof import('@/server/handlers/plans/over-limit/route')
  preview: typeof import('@/server/handlers/plans/downgrade-preview/route')
  warnings: typeof import('@/server/handlers/usage/warnings/route')
  dismiss: typeof import('@/server/handlers/usage/warnings/dismiss/route')
}

let H: Handlers
let db: typeof import('@learning-hub/db')
let coreUsage: typeof import('@learning-hub/core/usage')

beforeAll(async () => {
  H = {
    history: await import('@/server/handlers/plans/limits/history/route'),
    overLimit: await import('@/server/handlers/plans/over-limit/route'),
    preview: await import('@/server/handlers/plans/downgrade-preview/route'),
    warnings: await import('@/server/handlers/usage/warnings/route'),
    dismiss: await import('@/server/handlers/usage/warnings/dismiss/route'),
  }
  db = await import('@learning-hub/db')
  coreUsage = await import('@learning-hub/core/usage')
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

/** The current month window the handlers read, so meter rows land in it. */
function currentWindowStart(): string {
  const now = new Date().toISOString()
  return coreUsage.windowFor({ kind: 'calendar-month' }, 'UTC', now).start
}

describe('GET /api/plans/limits/history (LIM-001)', () => {
  it('serves recorded versions, sentinel-safe, oldest first', async () => {
    db.recordLimitVersion({
      limitKey: 'ai_requests_monthly',
      value: 100,
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      note: 'seed value',
      author: 'test',
    })
    db.recordLimitVersion({
      limitKey: 'published_pages',
      value: 'unlimited',
      effectiveFrom: '2026-02-01T00:00:00.000Z',
      note: 'raised to unlimited',
      author: 'test',
    })
    const res = await H.history.GET(new Request(url('/api/plans/limits/history'), ownerInit()))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    const history = body.history as { limitKey: string; versions: { value: unknown }[] }[]
    const ai = history.find((entry) => entry.limitKey === 'ai_requests_monthly')
    expect(ai?.versions[0]?.value).toBe(100)
    const pages = history.find((entry) => entry.limitKey === 'published_pages')
    expect(pages?.versions[0]?.value).toBe('unlimited')
    expect(JSON.stringify(body)).not.toContain('null,"unit"')

    const one = await H.history.GET(
      new Request(url('/api/plans/limits/history?key=ai_requests_monthly'), ownerInit()),
    )
    expect(((await readJson(one)).history as unknown[]).length).toBe(1)
  })
})

describe('warnings fire from the metering path (LMT-001)', () => {
  it('an 80% crossing fires exactly one visible warning with the meter count', async () => {
    db.incrementMeter({
      limitKey: 'ai_requests_monthly',
      windowStart: currentWindowStart(),
      windowEnd: null,
      unit: 'requests',
      by: 85,
    })
    const res = await H.warnings.GET(new Request(url('/api/usage/warnings'), ownerInit()))
    const body = await readJson(res)
    const warnings = body.warnings as {
      limitKey: string
      share: number
      usage: number
      visible: boolean
    }[]
    const fired = warnings.filter((w) => w.limitKey === 'ai_requests_monthly')
    expect(fired.length).toBe(1)
    expect(fired[0]?.share).toBe(0.8)
    expect(fired[0]?.usage).toBe(85) // the USE-001 count, not an estimate
    expect(fired[0]?.visible).toBe(true)

    // A second small increment does not re-fire the same threshold.
    db.incrementMeter({
      limitKey: 'ai_requests_monthly',
      windowStart: currentWindowStart(),
      windowEnd: null,
      unit: 'requests',
      by: 1,
    })
    const again = await readJson(
      await H.warnings.GET(new Request(url('/api/usage/warnings'), ownerInit())),
    )
    const refired = (again.warnings as { limitKey: string }[]).filter(
      (w) => w.limitKey === 'ai_requests_monthly',
    )
    expect(refired.length).toBe(1)
  })

  it('dismissal hides that threshold for the cycle; the wall is not dismissible', async () => {
    const cycle = currentWindowStart()
    const res = await H.dismiss.POST(
      new Request(
        url('/api/usage/warnings/dismiss'),
        ownerInit(post({ limitKey: 'ai_requests_monthly', share: 0.8, cycle })),
      ),
    )
    expect(res.status).toBe(200)
    const body = await readJson(
      await H.warnings.GET(new Request(url('/api/usage/warnings'), ownerInit())),
    )
    const fired = (body.warnings as { limitKey: string; visible: boolean }[]).find(
      (w) => w.limitKey === 'ai_requests_monthly',
    )
    expect(fired?.visible).toBe(false)

    const wall = await H.dismiss.POST(
      new Request(
        url('/api/usage/warnings/dismiss'),
        ownerInit(post({ limitKey: 'ai_requests_monthly', share: 1, cycle })),
      ),
    )
    expect(wall.status).toBe(400)
  })
})

describe('GET /api/plans/over-limit (DGL-001/003)', () => {
  it('computes the state per request and names the way out; nothing is deleted', async () => {
    // Free ai_requests_monthly is 100; the meter is at 86 from the warnings test.
    db.incrementMeter({
      limitKey: 'ai_requests_monthly',
      windowStart: currentWindowStart(),
      windowEnd: null,
      unit: 'requests',
      by: 50,
    })
    const res = await H.overLimit.GET(new Request(url('/api/plans/over-limit'), ownerInit()))
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.overLimit).toBe(true)
    const areas = body.areas as { limitKey: string; difference: number }[]
    expect(areas.map((area) => area.limitKey)).toEqual(['ai_requests_monthly'])
    expect(areas[0]?.difference).toBe(36)
    const ways = body.waysOut as { limitKey: string; ways: { id: string }[] }[]
    expect(ways[0]?.ways.map((way) => way.id)).toEqual(['remove', 'export-then-delete', 'upgrade'])
    expect(typeof body.clearWindowSeconds).toBe('number')
    expect(String(body.retentionNote)).toContain('Retention keeps running')
  })
})

describe('GET /api/plans/downgrade-preview (DGL-002)', () => {
  it('rejects an unknown plan and previews a real one', async () => {
    const bad = await H.preview.GET(
      new Request(url('/api/plans/downgrade-preview?to=enterprise'), ownerInit()),
    )
    expect(bad.status).toBe(400)
    const res = await H.preview.GET(
      new Request(url('/api/plans/downgrade-preview?to=free'), ownerInit()),
    )
    expect(res.status).toBe(200)
    const body = await readJson(res)
    expect(body.toPlan).toBe('free')
    // The local workspace is on free with ai usage 136 of 100: constrained.
    const constrained = body.constrained as { limitKey: string }[]
    expect(constrained.map((area) => area.limitKey)).toContain('ai_requests_monthly')
    expect((body.stops as string[]).length).toBeGreaterThan(0)
    expect((body.stays as string[]).join(' ')).toContain('Deletion keeps working')
    expect((body.confirm as { ownerOnly: boolean }).ownerOnly).toBe(true)
  })
})
