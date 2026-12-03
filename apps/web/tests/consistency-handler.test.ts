/**
 * GET /api/analytics/consistency handler test: the day ledger over real rows in
 * an isolated temp database that runs the migrations for real (the harness
 * shape used by insights-handler.test.ts and arena-api.test.ts).
 *
 * What is pinned here: which days count per source, that the combined ledger
 * applies the stored freeze balance and the declared pauses, that the payload
 * says out loud when the stored streak and the recorded days disagree, and that
 * nothing is reported as activity without a record behind it.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-consistency-test-')), 'consistency.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  route: typeof import('../src/server/handlers/analytics/consistency/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules
let revSeq = 0
let habitId = 0

type Mark = 'counted' | 'frozen' | 'amulet' | 'paused' | 'rest' | 'open' | 'missed'
type Ledger = {
  days: { date: string; weekday: number; mark: Mark; active: boolean }[]
  current: number
  best: number
  freezesLeft: number
  freezesUsed: { index: number; covered: string }[]
  brokenOn: string | null
  standing: { kind: string; by?: string; covered?: string; on?: string; until?: string }
  counts: Record<Mark, number>
}
type Report = {
  ok: boolean
  today: string
  window: { days: number; from: string; to: string }
  sources: { id: string; activeDays: number; ledger: Ledger }[]
  combined: {
    activeDays: number
    ledger: Ledger
    line: { current: number; breaksAfter: string | null }
  }
  recorded: { current: number; best: number; lastActiveDate: string | null; freezes: number }
  reconciliation: {
    agrees: boolean
    kind: string
    note: string
    recorded: number
    fromHistory: number
  }
  pauses: { start: string; end: string }[]
}

const day = (back: number) => new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10)

async function get(query = ''): Promise<{ status: number; body: Report }> {
  const res = await M.route.GET(
    new Request(`http://localhost/api/analytics/consistency${query}`, { headers: ownerHeaders() }),
  )
  return { status: res.status, body: (await res.json()) as Report }
}

function seedReview(at: string, state = 2): void {
  revSeq += 1
  M.db.db
    .insert(M.db.revlog)
    .values({
      id: revSeq,
      cardId: 1,
      rating: 3,
      state,
      elapsedDays: 1,
      scheduledDays: 1,
      timeMs: 3000,
      reviewedAt: at,
    })
    .run()
}

function seedFocus(localDate: string, id = `f-${localDate}`): void {
  M.db.db
    .insert(M.db.focusSessionRecords)
    .values({
      id,
      startedAt: `${localDate}T09:00:00.000Z`,
      endedAt: `${localDate}T10:00:00.000Z`,
      localDate,
      plannedMinutes: 60,
      focusedSeconds: 3000,
      createdAt: `${localDate}T10:00:00.000Z`,
    })
    .run()
}

function seedHabitLog(date: string): void {
  M.db.db.insert(M.db.habitLogs).values({ habitId, date }).run()
}

function setStreak(values: {
  current: number
  best: number
  lastActiveDate: string
  freezes: number
  amulet?: boolean
}): void {
  M.db.db.delete(M.db.streaks).run()
  M.db.db
    .insert(M.db.streaks)
    .values({
      current: values.current,
      best: values.best,
      lastActiveDate: values.lastActiveDate,
      freezes: values.freezes,
      weekendAmulet: values.amulet ?? false,
    })
    .run()
}

beforeAll(async () => {
  const dbMod = await import('@learning-hub/db')
  const routeMod = await import('../src/server/handlers/analytics/consistency/route')
  M = { route: routeMod, db: dbMod }
  habitId = M.db.db.insert(M.db.habits).values({ name: 'Read 10 minutes' }).returning().get().id
})

describe('GET /api/analytics/consistency', () => {
  it('refuses a caller with no session', async () => {
    const res = await M.route.GET(new Request('http://localhost/api/analytics/consistency'))
    expect(res.status).toBe(401)
  })

  it('rejects a window shorter than a week instead of clamping silently', async () => {
    const res = await M.route.GET(
      new Request('http://localhost/api/analytics/consistency?days=2', { headers: ownerHeaders() }),
    )
    expect(res.status).toBe(400)
  })

  it('reports an empty ledger on an empty database, with no invented activity', async () => {
    const { status, body } = await get()
    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.combined.activeDays).toBe(0)
    expect(body.combined.ledger.current).toBe(0)
    expect(body.combined.ledger.standing.kind).toBe('empty')
    expect(body.reconciliation.note).toContain('No streak yet')
    expect(body.sources.map((s) => s.id)).toEqual(['reviews', 'focus', 'habits'])
  })

  it('counts each source on its own days', async () => {
    seedReview(`${day(1)}T09:00:00.000Z`)
    seedReview(`${day(2)}T09:00:00.000Z`)
    seedFocus(day(2))
    seedHabitLog(day(3))
    const { body } = await get()
    const byId = new Map(body.sources.map((s) => [s.id, s]))
    expect(byId.get('reviews')!.activeDays).toBe(2)
    expect(byId.get('focus')!.activeDays).toBe(1)
    expect(byId.get('habits')!.activeDays).toBe(1)
    // combined = union, so three distinct days
    expect(body.combined.activeDays).toBe(3)
    expect(body.combined.ledger.current).toBe(3)
  })

  it('leaves the per-source ledgers raw: no freezes are spent on them', async () => {
    const { body } = await get()
    for (const source of body.sources) {
      expect(source.ledger.freezesUsed).toEqual([])
      expect(source.ledger.freezesLeft).toBe(0)
    }
  })

  it('covers a one day gap with a freeze and names the day it covered', async () => {
    // days 1,2,3 already active; add day 5 so day 4 is a single missed day
    seedReview(`${day(5)}T09:00:00.000Z`)
    setStreak({ current: 4, best: 4, lastActiveDate: day(1), freezes: 2 })
    const { body } = await get()
    expect(body.combined.ledger.days.find((d) => d.date === day(4))!.mark).toBe('frozen')
    expect(body.combined.ledger.freezesUsed).toEqual([{ index: 1, covered: day(4) }])
    expect(body.combined.ledger.freezesLeft).toBe(1)
    expect(body.combined.ledger.current).toBe(4)
  })

  it('says plainly when the stored streak is higher than the recorded days', async () => {
    setStreak({ current: 40, best: 40, lastActiveDate: day(1), freezes: 1 })
    const { body } = await get()
    expect(body.reconciliation.agrees).toBe(false)
    expect(body.reconciliation.kind).toBe('record-ahead')
    expect(body.reconciliation.recorded).toBe(40)
    expect(body.reconciliation.note).toContain('40')
  })

  it('agrees when the stored streak matches the recorded days', async () => {
    const { body } = await get()
    // Same balance the ledger just used (1), so the walk does not change:
    // the stored number and the recorded days now agree exactly.
    setStreak({
      current: body.combined.ledger.current,
      best: body.combined.ledger.current,
      lastActiveDate: day(1),
      freezes: 1,
    })
    const again = await get()
    expect(again.body.reconciliation.agrees).toBe(true)
    expect(again.body.reconciliation.kind).toBe('agrees')
  })

  it('marks a declared pause as paused, not missed, and keeps the run alive', async () => {
    M.db.db
      .insert(M.db.streakPauses)
      .values({
        habitId: null,
        startDate: day(2),
        endDate: day(2),
        createdDate: day(4),
        createdAt: Date.now(),
      })
      .run()
    const { body } = await get()
    expect(body.combined.ledger.days.find((d) => d.date === day(2))!.mark).toBe('paused')
    expect(body.pauses.length).toBe(1)
  })

  it('reports a habit-scoped pause separately from the streak pause list', async () => {
    M.db.db
      .insert(M.db.streakPauses)
      .values({
        habitId,
        startDate: day(10),
        endDate: day(9),
        createdDate: day(11),
        createdAt: Date.now(),
      })
      .run()
    const { body } = await get()
    expect(body.pauses.length).toBe(1)
    expect(body.pauses[0]!.start).toBe(day(2))
  })

  it('honours the requested window and never returns days outside it', async () => {
    const { body } = await get('?days=14')
    expect(body.window.days).toBe(14)
    expect(body.combined.ledger.days).toHaveLength(14)
    expect(body.combined.ledger.days[body.combined.ledger.days.length - 1]!.date).toBe(body.today)
    const marks = body.combined.ledger.days.map((d) => d.mark)
    expect(marks.reduce((n, m) => n + (m === 'counted' ? 1 : 0), 0)).toBeLessThanOrEqual(14)
  })

  it('keeps today open rather than calling it missed', async () => {
    const { body } = await get()
    const todayRow = body.combined.ledger.days.find((d) => d.date === body.today)!
    expect(todayRow.mark === 'open' || todayRow.mark === 'counted').toBe(true)
  })

  it('counts every day of the window exactly once', async () => {
    const { body } = await get('?days=30')
    const total = Object.values(body.combined.ledger.counts).reduce((a, b) => a + b, 0)
    expect(total).toBe(30)
  })
})
