/**
 * /api/focus/goal (AMB-903.4), against an isolated temp database that runs the
 * migrations for real: the owner comes from the verified session, the numbers
 * come from session records only, and the preferences are the query.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { dayKey } from '@learning-hub/core/streaks'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-focus-goal-')), 'api.db')

let route: typeof import('@/server/handlers/focus/goal/route')
let pair: typeof import('@/server/handlers/auth/pair/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/focus/goal/route')
  pair = await import('@/server/handlers/auth/pair/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const ctx = { params: Promise.resolve({}) }
const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }
const TODAY = dayKey(new Date(), 0)

const get = (query = '', headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3000/api/focus/goal${query}`, {
    headers: { ...HEADERS, ...headers },
  })

/** Inserts one finished session record on a local date. */
function seed(localDate: string, minutes: number, startedAt = `${localDate}T09:00:00.000Z`) {
  dbm
    .getDb()
    .insert(dbm.focusSessionRecords)
    .values({
      id: `rec-${localDate}-${minutes}-${Math.random().toString(36).slice(2, 8)}`,
      startedAt,
      endedAt: `${localDate}T09:${String(minutes).padStart(2, '0')}:00.000Z`,
      localDate,
      plannedMinutes: minutes,
      focusedSeconds: minutes * 60,
      breaks: 0,
      endedEarly: false,
      restored: false,
      interruptionsUntracked: false,
      createdAt: new Date().toISOString(),
    })
    .run()
}

describe('identity', () => {
  it('refuses a read with no session', async () => {
    const res = await route.GET(get(), ctx)
    expect(res.status).toBe(401)
  })
})

describe('with an owner session', () => {
  let cookie = ''

  it('pairs an owner and keeps the session cookie', async () => {
    const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const res = await pair.POST(
      new Request('http://localhost:3000/api/auth/pair', {
        method: 'POST',
        headers: { ...HEADERS, 'content-type': 'application/json' },
        body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
      }),
      ctx,
    )
    expect(res.status).toBe(201)
    cookie = res.headers.get('set-cookie')!.split(';')[0]!
  })

  it('reports the shipped goal and today\u2019s progress from session records', async () => {
    seed(TODAY, 25)
    seed(TODAY, 20)
    seed('2026-11-20', 300) // another month: must not leak into today or this week
    const body = await (await route.GET(get('', { cookie }), ctx)).json()
    expect(body.settings).toEqual({ dailyMinutes: 90, blockMinutes: 25, restDays: [] })
    expect(body.todayKey).toBe(TODAY)
    expect(body.today).toMatchObject({
      enabled: true,
      restDay: false,
      focusedMinutes: 45,
      goalMinutes: 90,
      remainingMinutes: 45,
      met: false,
      plannedBlocks: 4,
      blocksRemaining: 1,
      nextBlockMinutes: 25,
    })
  })

  it('takes the goal, the block length and the first day of the week from the query', async () => {
    const body = await (
      await route.GET(get('?dailyMinutes=60&blockMinutes=30&firstDayOfWeek=7', { cookie }), ctx)
    ).json()
    expect(body.settings).toEqual({ dailyMinutes: 60, blockMinutes: 30, restDays: [] })
    expect(body.today.goalMinutes).toBe(60)
    expect(body.today.remainingMinutes).toBe(15)
    expect(body.today.plannedBlocks).toBe(2)
    expect(body.today.nextBlockMinutes).toBe(15)
    expect(body.week.days).toHaveLength(7)
    expect(body.week.todayIndex).toBeGreaterThanOrEqual(0)
  })

  it('reads a rest day as no goal, and keeps the minutes already recorded', async () => {
    const weekday = new Date(`${TODAY}T00:00:00Z`).getUTCDay() || 7
    const body = await (
      await route.GET(get(`?dailyMinutes=90&restDays=${weekday}`, { cookie }), ctx)
    ).json()
    expect(body.settings.restDays).toEqual([weekday])
    expect(body.today).toMatchObject({
      restDay: true,
      goalMinutes: 0,
      remainingMinutes: 0,
      met: false,
      focusedMinutes: 45,
      overMinutes: 0,
    })
    expect(body.week.restDays).toBeGreaterThanOrEqual(1)
  })

  it('reads a goal of 0 as off, not as a zero target', async () => {
    const body = await (await route.GET(get('?dailyMinutes=0', { cookie }), ctx)).json()
    expect(body.today.enabled).toBe(false)
    expect(body.today.goalMinutes).toBe(0)
    expect(body.today.remainingMinutes).toBe(0)
    expect(body.week.goalDays).toBe(0)
  })

  it('counts a met day in the week once the goal is reached', async () => {
    const body = await (await route.GET(get('?dailyMinutes=40', { cookie }), ctx)).json()
    expect(body.today.met).toBe(true)
    expect(body.today.overMinutes).toBe(5)
    expect(body.week.metDays).toBe(1)
    expect(body.week.goalDays).toBeGreaterThanOrEqual(1)
  })

  it('maps bad query values to 400 instead of guessing', async () => {
    for (const query of [
      '?dailyMinutes=9999',
      '?dailyMinutes=-1',
      '?blockMinutes=2',
      '?restDays=8',
      '?restDays=1,x',
      '?firstDayOfWeek=9',
    ]) {
      const res = await route.GET(get(query, { cookie }), ctx)
      expect(res.status, query).toBe(400)
    }
  })
})
