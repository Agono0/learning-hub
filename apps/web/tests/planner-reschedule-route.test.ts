/**
 * The reschedule and workload routes (spec 19.2 PLN-112, PLN-113): a move shifts the blocks it overlaps and
 * stores the day, a dry run stores nothing, undo restores the shifted blocks, a refused request changes nothing,
 * and the workload route totals planned against available minutes.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-resched-route-')), 'p.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let reschedule: typeof import('../src/server/handlers/planner/reschedule/route')
let workload: typeof import('../src/server/handlers/planner/workload/route')
let dbm: typeof import('@learning-hub/db')

const day = '2026-12-02'
const window = { startMinute: 540, endMinute: 900 }

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  reschedule = await import('../src/server/handlers/planner/reschedule/route')
  workload = await import('../src/server/handlers/planner/workload/route')
})

beforeEach(() => {
  dbm.replacePlannedBlocks(
    [
      {
        date: day,
        startMinute: 540,
        endMinute: 600,
        minutes: 60,
        courseId: 7,
        label: 'Statistics',
      },
      { date: day, startMinute: 600, endMinute: 660, minutes: 60, courseId: 8, label: 'Algebra' },
    ],
    { from: day, to: day },
  )
})

const post = (json: unknown) =>
  reschedule.POST(owner.request('/api/planner/reschedule', { method: 'POST', json }))
const stored = () => dbm.listPlannedBlocks({ from: day, to: day })

describe('POST /api/planner/reschedule', () => {
  it('401 without a session', async () => {
    const res = await reschedule.POST(
      new Request('http://localhost:3000/api/planner/reschedule', {
        method: 'POST',
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
        body: '{}',
      }),
    )
    expect(res.status).toBe(401)
  })

  it('moves the block it lands on and stores the day', async () => {
    const res = await post({
      action: 'conflict',
      date: day,
      changed: { startMinute: 600, endMinute: 660, from: { startMinute: 540, endMinute: 600 } },
      window,
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.applied).toBe(true)
    expect(body.moved.length).toBeGreaterThan(0)
    const rows = stored()
    expect(rows).toHaveLength(2)
    expect(rows.find((r) => r.courseId === 7)!.startMinute).toBe(600)
    expect(rows.find((r) => r.courseId === 8)!.startMinute).toBeGreaterThanOrEqual(660)
  })

  it('stores nothing on a dry run', async () => {
    const before = stored()
    const res = await post({
      action: 'conflict',
      date: day,
      dryRun: true,
      changed: { startMinute: 600, endMinute: 660, from: { startMinute: 540, endMinute: 600 } },
      window,
    })
    expect((await res.json()).applied).toBe(false)
    expect(stored()).toEqual(before)
  })

  it('undo puts a pulled-forward block back', async () => {
    const moved = await (
      await post({
        action: 'early-finish',
        date: day,
        finished: { startMinute: 540, endMinute: 600 },
        freedFrom: 540,
        window,
      })
    ).json()
    expect(moved.applied).toBe(true)
    const res = await post({ action: 'undo', date: day, undo: moved.undo })
    expect(res.status).toBe(200)
    const algebra = stored().find((r) => r.courseId === 8)!
    expect([algebra.startMinute, algebra.endMinute]).toEqual([600, 660])
  })

  it("undo that would overlap the learner's own change is refused with 409 and changes nothing", async () => {
    const moved = await (
      await post({
        action: 'conflict',
        date: day,
        changed: { startMinute: 600, endMinute: 660, from: { startMinute: 540, endMinute: 600 } },
        window,
      })
    ).json()
    const before = JSON.stringify(stored())
    const res = await post({ action: 'undo', date: day, undo: moved.undo })
    expect(res.status).toBe(409)
    expect(JSON.stringify(stored())).toBe(before)
  })

  it('404 when no block sits where the move started, and the day is unchanged', async () => {
    const before = stored()
    const res = await post({
      action: 'conflict',
      date: day,
      changed: { startMinute: 700, endMinute: 760, from: { startMinute: 100, endMinute: 160 } },
      window,
    })
    expect(res.status).toBe(404)
    expect(stored()).toEqual(before)
  })

  it('400 for a malformed day key', async () => {
    const res = await post({ action: 'undo', date: 'tomorrow', undo: { restore: [], remove: [] } })
    expect(res.status).toBe(400)
  })
})

describe('GET /api/planner/workload', () => {
  const get = (qs: string) => workload.GET(owner.request(`/api/planner/workload?${qs}`))

  it('says the plan is over when planned exceeds available', async () => {
    const body = await (await get(`day=${day}&availableMinutes=90`)).json()
    expect(body.day.plannedMinutes).toBe(120)
    expect(body.day.overcommitted).toBe(true)
    expect(body.day.overByMinutes).toBe(30)
  })

  it('says it fits with enough time', async () => {
    const body = await (await get(`day=${day}&availableMinutes=240`)).json()
    expect(body.day.overcommitted).toBe(false)
  })

  it('400 for weekStart without a valid zone', async () => {
    expect((await get(`day=${day}&availableMinutes=60&weekStart=1`)).status).toBe(400)
    expect((await get(`day=${day}&availableMinutes=60&weekStart=1&zone=Nope/Zone`)).status).toBe(
      400,
    )
  })
})

describe('POST /api/planner/deadlines', () => {
  let deadlines: typeof import('../src/server/handlers/planner/deadlines/route')
  beforeAll(async () => {
    deadlines = await import('../src/server/handlers/planner/deadlines/route')
  })
  const call = (json: unknown) =>
    deadlines.POST(owner.request('/api/planner/deadlines', { method: 'POST', json }))

  it('counts standing in the learner zone and never proposes moving a hard deadline', async () => {
    const res = await call({
      zone: 'Africa/Cairo',
      now: '2026-12-02T10:00:00.000Z',
      moveTo: '2026-12-20',
      deadlines: [
        { id: 'a', label: 'Exam', day: '2026-12-10', kind: 'hard' },
        { id: 'b', label: 'Essay', day: '2026-12-01', kind: 'soft' },
        { id: 'c', label: 'Quiz', day: '2026-12-02', time: '23:30', kind: 'soft' },
      ],
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    const by = Object.fromEntries(body.deadlines.map((d: { id: string }) => [d.id, d]))
    expect(by.a.standing).toBe('upcoming')
    expect(by.a.move).toEqual({ allowed: false, reason: 'hard-deadline' })
    expect(by.b.standing).toBe('missed')
    expect(by.b.move).toEqual({ allowed: false, reason: 'missed' })
    expect(by.c.standing).toBe('today')
    expect(body.bindingId).toBe('c')
  })

  it('400 for an unknown zone', async () => {
    const res = await call({ zone: 'Nope/Zone', deadlines: [] })
    expect(res.status).toBe(400)
  })
})

describe('GET /api/planner/week-suggestions', () => {
  let week: typeof import('../src/server/handlers/planner/week-suggestions/route')
  beforeAll(async () => {
    week = await import('../src/server/handlers/planner/week-suggestions/route')
  })
  const get = (qs: string) => week.GET(owner.request(`/api/planner/week-suggestions?${qs}`))

  it('reads the week of the day and raises nothing for a quiet week', async () => {
    const res = await get(`day=${day}&weekStart=1`)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.weekStart).toBe('2026-11-30')
    expect(body.days).toHaveLength(7)
    expect(body.suggestions).toEqual([])
  })

  it('400 for a malformed day', async () => {
    expect((await get('day=soon')).status).toBe(400)
  })
})

describe('GET /api/planner/month', () => {
  let month: typeof import('../src/server/handlers/planner/month/route')
  beforeAll(async () => {
    month = await import('../src/server/handlers/planner/month/route')
  })
  const get = (qs: string) => month.GET(owner.request(`/api/planner/month?${qs}`))

  it('sums the planned blocks of the month and says done is not measured without a session', async () => {
    const body = await (await get('month=2026-12&weekStart=1')).json()
    expect(body.from).toBe('2026-12-01')
    expect(body.to).toBe('2026-12-31')
    expect(body.plannedMinutes).toBe(120)
    expect(body.doneMinutes).toBeNull()
    expect(body.weeks.reduce((n: number, w: { days: number }) => n + w.days, 0)).toBe(31)
  })

  it('400 for a malformed month', async () => {
    expect((await get('month=2026-13')).status).toBe(400)
  })
})

describe('POST /api/planner/rebalance and GET /api/planner/history', () => {
  let rebalance: typeof import('../src/server/handlers/planner/rebalance/route')
  let history: typeof import('../src/server/handlers/planner/history/route')
  const d1 = '2026-12-03'
  const d2 = '2026-12-04'
  beforeAll(async () => {
    rebalance = await import('../src/server/handlers/planner/rebalance/route')
    history = await import('../src/server/handlers/planner/history/route')
  })
  beforeEach(() => {
    // three blocks on one day, nothing on the next
    dbm.replacePlannedBlocks(
      [540, 600, 660].map((s) => ({
        date: d1,
        startMinute: s,
        endMinute: s + 60,
        minutes: 60,
        courseId: 7,
        label: 'Statistics',
      })),
      { from: d1, to: '2026-12-10' },
    )
  })
  const send = (json: unknown) =>
    rebalance.POST(owner.request('/api/planner/rebalance', { method: 'POST', json }))
  const base = { today: d1, lastDay: d2, ceilingItems: 2 }

  it('401 without a session', async () => {
    const res = await rebalance.POST(
      new Request('http://localhost:3000/api/planner/rebalance', {
        method: 'POST',
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
        body: '{}',
      }),
    )
    expect(res.status).toBe(401)
  })

  it('preview stores nothing', async () => {
    const body = await (await send({ action: 'preview', ...base })).json()
    expect(body.preview.moves.length).toBe(1)
    expect(dbm.listPlannedBlocks({ from: d1, to: d2 }).filter((b) => b.date === d1)).toHaveLength(3)
  })

  it('refuse changes nothing', async () => {
    const body = await (await send({ action: 'refuse', ...base })).json()
    expect(body.changed).toBe(false)
    expect(dbm.listPlannedBlocks({ from: d1, to: d2 })).toHaveLength(3)
  })

  it('accept moves the block, appends one history entry and the history route lists it', async () => {
    const p = await (await send({ action: 'preview', ...base })).json()
    const res = await send({ action: 'accept', ...base, fingerprint: p.fingerprint })
    const body = await res.json()
    expect(body.applied).toBe(1)
    expect(dbm.listPlannedBlocks({ from: d2, to: d2 })).toHaveLength(1)
    const h = await (await history.GET(owner.request('/api/planner/history?pageSize=5'))).json()
    expect(h.entries.length).toBeGreaterThanOrEqual(1)
    expect(h.entries[0].kind).toBe('rebalance-accepted')
  })

  it('409 when the plan changed after the preview', async () => {
    const p = await (await send({ action: 'preview', ...base })).json()
    dbm.replacePlannedBlocks([], { from: d1, to: '2026-12-10' })
    const res = await send({ action: 'accept', ...base, fingerprint: p.fingerprint })
    expect(res.status).toBe(409)
  })

  it('400 when the last day is before today', async () => {
    expect(
      (await send({ action: 'preview', today: d2, lastDay: d1, ceilingItems: 2 })).status,
    ).toBe(400)
  })
})
