/**
 * GET /api/metrics/streak through the route. #951 rewrote core's focus/streak.ts and dropped the
 * exports this route imports, so the route answered 500 to everyone while the typecheck (not run
 * on apps/web here) and the cheap set stayed green. This calls the route.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'streak-route-')), 'db.sqlite')

let db: typeof import('@learning-hub/db')
let route: typeof import('../src/server/handlers/metrics/streak/route')

const dayAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)
const get = (headers: Record<string, string> = ownerHeaders()) =>
  route.GET(new Request('http://localhost/api/metrics/streak?tzOffset=0', { headers }))

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/metrics/streak/route')
})

describe('GET /api/metrics/streak', () => {
  it('answers 401 to an anonymous caller', async () => {
    expect((await get({})).status).toBe(401)
  })

  it('answers 200 with the streak card shape on an empty install', async () => {
    const res = await get()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.streak).toMatchObject({ current: 0, longest: 0, countsToday: false })
    expect(body.weeklyGoal).toMatchObject({ minutes: 0, goalMinutes: 150, complete: false })
  })

  it('counts two consecutive days of 25 focused minutes, today included', async () => {
    for (const n of [0, 1]) {
      db.insertSessionRecord({
        segments: [{ startedAt: `${dayAgo(n)}T10:00:00Z`, endedAt: `${dayAgo(n)}T10:25:00Z` }],
        plannedMinutes: 25,
        breaks: 0,
        localDate: dayAgo(n),
        workspaceId: null,
      })
    }
    const body = await (await get()).json()
    expect(body.streak).toMatchObject({ current: 2, longest: 2, countsToday: true })
    expect(body.weeklyGoal.minutes).toBeGreaterThanOrEqual(25)
  })
})
