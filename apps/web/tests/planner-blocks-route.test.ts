/**
 * The dated plan blocks route (spec 19.2 PLN-110, 19.24 PLN-323): a preview places blocks and
 * writes nothing, a commit replaces the week in one transaction, a second commit is idempotent
 * rather than additive, and the route refuses an anonymous caller.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-blocks-route-')), 'p.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let route: typeof import('../src/server/handlers/planner/blocks/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/planner/blocks/route')
  // A saved weekly template: Wednesday (weekday 3) asks for 60 minutes of one course.
  dbm.saveStudyPlan({
    weeklyMinutes: 60,
    restDay: null,
    plan: {
      weeks: 4,
      weeklyMinutes: 60,
      restDay: null,
      blocks: [{ day: 3, minutes: 60, courseId: 7, label: 'Statistics' }],
    },
  })
})

const days = [{ date: '2026-12-02', weekday: 3, startMinute: 9 * 60, endMinute: 11 * 60 }]

const post = (json: unknown) =>
  route.POST(owner.request('/api/planner/blocks', { method: 'POST', json }))

const stored = () => dbm.listPlannedBlocks({ from: '2026-12-01', to: '2026-12-07' })

describe('POST /api/planner/blocks', () => {
  it('401 without a session', async () => {
    const res = await route.POST(
      new Request('http://localhost:3000/api/planner/blocks', {
        method: 'POST',
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
        body: JSON.stringify({ days }),
      }),
    )
    expect(res.status).toBe(401)
  })

  it('places the saved template and writes nothing on a dry run', async () => {
    const res = await post({ days, dryRun: true })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.dryRun).toBe(true)
    expect(body.blocks).toHaveLength(1)
    expect(body.blocks[0]).toMatchObject({
      date: '2026-12-02',
      startMinute: 9 * 60,
      minutes: 60,
      courseId: 7,
      label: 'Statistics',
    })
    expect(body.totalShortfallMinutes).toBe(0)
    expect(stored()).toHaveLength(0)
  })

  it('commits the week and reads it back', async () => {
    const res = await post({ days })
    const body = await res.json()
    expect(body.stored).toEqual({ deleted: 0, created: 1 })
    expect(stored()).toHaveLength(1)

    const read = await route.GET(owner.request('/api/planner/blocks?from=2026-12-01&to=2026-12-07'))
    const readBody = await read.json()
    expect(readBody.blocks).toHaveLength(1)
    expect(readBody.days[0].minutes).toBe(60)
  })

  it('replacing the same week is idempotent, not additive', async () => {
    const res = await post({ days })
    const body = await res.json()
    expect(body.stored).toEqual({ deleted: 1, created: 1 })
    expect(stored()).toHaveLength(1)
  })

  it('reports a shortfall in minutes when the day cannot hold the plan', async () => {
    const res = await post({
      days: [{ date: '2026-12-09', weekday: 3, startMinute: 9 * 60, endMinute: 9 * 60 + 25 }],
      dryRun: true,
    })
    const body = await res.json()
    expect(body.days[0].requestedMinutes).toBe(60)
    expect(body.days[0].placedMinutes).toBe(25)
    expect(body.days[0].shortfallMinutes).toBe(35)
    expect(body.days[0].overCapacity).toBe(true)
  })

  it('states a day with no study hours as unavailable', async () => {
    const res = await post({
      days: [{ date: '2026-12-10', weekday: 4, startMinute: 0, endMinute: 0 }],
      dryRun: true,
    })
    const body = await res.json()
    expect(body.days[0].unavailable).toBe(true)
    expect(body.blocks).toHaveLength(0)
  })

  it('rejects a malformed day key', async () => {
    const res = await post({
      days: [{ date: '2/12/2026', weekday: 3, startMinute: 0, endMinute: 60 }],
    })
    expect(res.status).toBe(400)
  })
})

describe('GET /api/planner/blocks', () => {
  it('rejects a range that runs backwards', async () => {
    const res = await route.GET(owner.request('/api/planner/blocks?from=2026-12-07&to=2026-12-01'))
    expect(res.status).toBe(400)
  })
})
