/**
 * GET /api/review/heatmap — the review heatmap's day series (RH-001).
 *
 * What is pinned here: the route refuses an anonymous caller, answers 400 for a
 * range it does not have, defaults to the year, and reads REAL revlog rows for
 * the range's day window (undone reviews excluded, the same undo semantics as
 * every other review stat). An empty history answers zeros with an empty day
 * list — the grid draws empty cells, it never invents activity.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rh-test-')), 'heatmap.db')

interface HeatmapBody {
  range: string
  today: string
  from: string
  to: string
  days: { day: string; count: number }[]
  summary: {
    total: number
    activeDays: number
    longestRun: number
    currentStreak: number
    busiestDay: { day: string; count: number } | null
  }
  history: { firstDay: string | null; daysWithReviews: number }
}

let route: typeof import('../src/server/handlers/review/heatmap/route')
let dbm: typeof import('@learning-hub/db')
let revSeq = 0

const utcDay = (back = 0): string =>
  new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10)

async function get(query = ''): Promise<{ status: number; body: HeatmapBody }> {
  const res = await route.GET(
    new Request(`http://localhost/api/review/heatmap${query}`, { headers: ownerHeaders() }),
  )
  return { status: res.status, body: (await res.json()) as HeatmapBody }
}

function seedReview(at: string, opts: { undone?: boolean } = {}): void {
  revSeq += 1
  dbm.db
    .insert(dbm.revlog)
    .values({
      id: revSeq,
      cardId: 1,
      rating: 3,
      state: 2,
      elapsedDays: 1,
      scheduledDays: 1,
      timeMs: 3000,
      reviewedAt: at,
    })
    .run()
  if (opts.undone) {
    dbm.db.insert(dbm.revlogUndos).values({ revlogId: revSeq, cardId: 1, undoneAt: at }).run()
  }
}

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('../src/server/handlers/review/heatmap/route')
})

describe('GET /api/review/heatmap', () => {
  it('refuses an anonymous caller', async () => {
    const res = await route.GET(new Request('http://localhost/api/review/heatmap?range=week'))
    expect(res.status).toBe(401)
  })

  it('answers 400 for a range it does not have', async () => {
    const { status } = await get('?range=fortnight')
    expect(status).toBe(400)
  })

  it('answers an empty history with zeros, not invented activity', async () => {
    const { status, body } = await get('?range=year')
    expect(status).toBe(200)
    expect(body.range).toBe('year') // the default
    expect(body.days).toEqual([])
    expect(body.summary).toEqual({
      total: 0,
      activeDays: 0,
      longestRun: 0,
      currentStreak: 0,
      busiestDay: null,
    })
    expect(body.history).toEqual({ firstDay: null, daysWithReviews: 0 })
  })

  it('reads the real rows in each range and counts them once', async () => {
    const today = utcDay(0)
    const yesterday = utcDay(1)
    // 3 reviews today, 2 yesterday, and one that was undone and must not count.
    seedReview(`${today}T09:00:00.000Z`)
    seedReview(`${today}T10:00:00.000Z`)
    seedReview(`${today}T11:00:00.000Z`)
    seedReview(`${yesterday}T09:00:00.000Z`)
    seedReview(`${yesterday}T10:00:00.000Z`)
    seedReview(`${today}T12:00:00.000Z`, { undone: true })

    const week = await get('?range=week')
    expect(week.status).toBe(200)
    expect(week.body.today).toBe(today)
    expect(week.body.days.find((d) => d.day === today)?.count).toBe(3)
    // Yesterday is in this week unless today is a Monday.
    if (yesterday >= week.body.from) {
      expect(week.body.days.find((d) => d.day === yesterday)?.count).toBe(2)
    }
    expect(week.body.summary.total).toBe(week.body.days.reduce((sum, d) => sum + d.count, 0))
    expect(week.body.summary.busiestDay).toEqual({ day: today, count: 3 })
    expect(week.body.summary.activeDays).toBeGreaterThanOrEqual(1)

    const month = await get('?range=month')
    expect(month.body.from.slice(8)).toBe('01')
    expect(month.body.to >= today).toBe(true)
    expect(month.body.summary.total).toBeGreaterThanOrEqual(3)

    const year = await get('?range=year')
    // 53 Monday-aligned columns, so the window starts on a Monday.
    const [y, m, d] = year.body.from.split('-').map(Number) as [number, number, number]
    expect((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7).toBe(0)
    expect(year.body.summary.total).toBeGreaterThanOrEqual(3)
    expect(year.body.history.daysWithReviews).toBeGreaterThanOrEqual(1)
    expect(year.body.history.firstDay).not.toBeNull()
  })
})
