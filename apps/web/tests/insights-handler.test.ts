/**
 * GET /api/insights handler integration test: mature-only retention with a
 * minimum, local-day bucketing through tzOffset, focus from
 * focus_session_records (non-deleted), and the empty database.
 * Harness shape copied from apps/web/tests/arena-api.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-insights-test-')), 'insights.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  insights: typeof import('../src/server/handlers/insights/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules
let revSeq = 0

type Report = {
  ok: boolean
  daysWithRetention: number
  insights: Array<{ id: string; r: number | null; n: number; reliable: boolean }>
}

async function get(query = ''): Promise<{ status: number; body: Report }> {
  const res = await M.insights.GET(
    new Request(`http://localhost/api/insights${query}`, { headers: ownerHeaders() }),
  )
  return { status: res.status, body: (await res.json()) as Report }
}

/** UTC calendar day `back` days before today, as YYYY-MM-DD. */
function utcDay(back: number): string {
  return new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10)
}

function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
}

/** `mature` revlog rows with state 2 (`correct` of them rating 3, rest rating 1) at `at`. */
function seedMature(at: string, mature: number, correct: number): number[] {
  const ids: number[] = []
  for (let i = 0; i < mature; i++) {
    revSeq += 1
    ids.push(revSeq)
    M.db.db
      .insert(M.db.revlog)
      .values({
        id: revSeq,
        cardId: 1,
        rating: i < correct ? 3 : 1,
        state: 2,
        elapsedDays: 1,
        scheduledDays: 1,
        timeMs: 3000,
        reviewedAt: at,
      })
      .run()
  }
  return ids
}

function seedNew(at: string, count: number): void {
  for (let i = 0; i < count; i++) {
    revSeq += 1
    M.db.db
      .insert(M.db.revlog)
      .values({
        id: revSeq,
        cardId: 1,
        rating: 1,
        state: 0,
        elapsedDays: 0,
        scheduledDays: 0,
        timeMs: 3000,
        reviewedAt: at,
      })
      .run()
  }
}

function seedSleep(date: string, hours: number): void {
  M.db.db.insert(M.db.physioLog).values({ date, sleepHours: hours }).run()
}

function seedFocus(id: string, localDate: string, seconds: number, deleted = false): void {
  M.db.db
    .insert(M.db.focusSessionRecords)
    .values({
      id,
      startedAt: `${localDate}T09:00:00.000Z`,
      endedAt: `${localDate}T10:00:00.000Z`,
      localDate,
      plannedMinutes: 60,
      focusedSeconds: seconds,
      deletedAt: deleted ? `${localDate}T11:00:00.000Z` : null,
      createdAt: `${localDate}T10:00:00.000Z`,
    })
    .run()
}

const pair = (r: Report, id: string) => r.insights.find((i) => i.id === id)!

beforeAll(async () => {
  const dbMod = await import('@learning-hub/db')
  const insightsMod = await import('../src/server/handlers/insights/route')
  M = { insights: insightsMod, db: dbMod }
})

describe('GET /api/insights', () => {
  it('refuses a caller with no session', async () => {
    const res = await M.insights.GET(new Request('http://localhost/api/insights'))
    expect(res.status).toBe(401)
    expect((await res.json()).code).toBe('auth_required')
  })

  it('returns six empty, unreliable insights on an empty database', async () => {
    const { status, body } = await get()
    expect(status).toBe(200)
    expect(body.ok).toBe(true)
    expect(body.daysWithRetention).toBe(0)
    expect(body.insights).toHaveLength(6)
    for (const i of body.insights) {
      expect(i.r).toBeNull()
      expect(i.reliable).toBe(false)
    }
  })

  it('reads focus from non-deleted focus_session_records by local date', async () => {
    const days = [utcDay(10), utcDay(11), utcDay(12)]
    seedFocus('f1', days[0]!, 1800)
    seedFocus('f2', days[1]!, 3600)
    seedFocus('f3', days[2]!, 5400)
    seedSleep(days[0]!, 6)
    seedSleep(days[1]!, 7)
    seedSleep(days[2]!, 8)
    // a deleted record on a fourth day must not create a pair
    const fourth = utcDay(13)
    seedFocus('f4-deleted', fourth, 600, true)
    seedSleep(fourth, 9)
    const { body } = await get()
    const sf = pair(body, 'sleep-focus')
    expect(sf.n).toBe(3)
    expect(sf.r).toBeCloseTo(1, 6)
  })

  it('ignores retention on days with fewer than 5 mature reviews', async () => {
    const before = (await get()).body.daysWithRetention
    seedMature(`${utcDay(20)}T12:00:00.000Z`, 4, 3)
    seedNew(`${utcDay(20)}T12:30:00.000Z`, 20)
    const after = (await get()).body.daysWithRetention
    expect(after - before).toBe(0)
  })

  it('counts a day with 5 mature reviews and ignores new-card reviews', async () => {
    const before = (await get()).body.daysWithRetention
    seedMature(`${utcDay(21)}T12:00:00.000Z`, 5, 4)
    seedNew(`${utcDay(21)}T12:30:00.000Z`, 20)
    const after = (await get()).body.daysWithRetention
    expect(after - before).toBe(1)
  })

  it('excludes undone mature reviews', async () => {
    const before = (await get()).body.daysWithRetention
    const ids = seedMature(`${utcDay(22)}T12:00:00.000Z`, 5, 5)
    M.db.db.insert(M.db.revlogUndos).values({ revlogId: ids[0]!, cardId: 1 }).run()
    const after = (await get()).body.daysWithRetention
    expect(after - before).toBe(0)
  })

  it('buckets days by tzOffset: 22:30 UTC at UTC+2 is the next local day', async () => {
    const d1 = utcDay(30)
    const d2 = addDays(d1, 1)
    const d3 = addDays(d1, 2)
    // reviews at 22:30 UTC; retention 1.0, 0.8, 0.4 on UTC days d1, d2, d3
    seedMature(`${d1}T22:30:00.000Z`, 5, 5)
    seedMature(`${d2}T22:30:00.000Z`, 5, 4)
    seedMature(`${d3}T22:30:00.000Z`, 5, 2)
    // sleep logged for the local days d2, d3, d4
    seedSleep(d2, 8)
    seedSleep(d3, 7)
    seedSleep(addDays(d1, 3), 6)
    const local = pair((await get('?tzOffset=-120')).body, 'sleep-retention')
    const utc = pair((await get()).body, 'sleep-retention')
    // with the offset all three days pair (r positive); without it only d2 and d3 pair
    expect(local.n).toBe(3)
    expect(utc.n).toBe(2)
    expect(local.r).toBeGreaterThan(0.9)
  })

  it('falls back to UTC for an invalid tzOffset', async () => {
    const { status } = await get('?tzOffset=abc')
    expect(status).toBe(200)
  })
})
