/**
 * GET /habits answered the streak with a rule core does not use.
 *
 * The route walked the logged day keys backwards one day at a time, and its comment said it was
 * "the same math as the MCP habit_list tool". Core's rule (`computeHabitStreak`, used by the web
 * insights page) is not a consecutive-day walk: a `timesPerWeek` habit is a streak of weeks that
 * met their quota, a paused range is neutral, and a repaired day counts. So the same habit could
 * show a live streak on the web and a broken one on the headless server - the route resolved
 * something core owns, with its own simpler rule.
 *
 * This test seeds a habit that meets a twice-a-week quota and never logs two days in a row, then
 * asserts the route reports the number core's rule produces, and that the old walk would have
 * produced a different one, which is what makes it a regression test rather than a tautology.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-habit-streak-')), 'db.sqlite')

import { dayKey } from '@learning-hub/core'
import { computeHabitStreak } from '@learning-hub/core/habits/streak'
import { db, habitLogs, habits } from '@learning-hub/db'
import { habitContextFor, getHabitPlan, saveHabitPlan } from '@learning-hub/db/repos/habit-plans'
import { habitsRoutes } from '../src/routes/habits'

const DAY_MS = 86_400_000
const daysAgo = (n: number): string => dayKey(new Date(Date.now() - n * DAY_MS), 0)

/** The route's answer for GET /habits, as the server would send it. */
async function getHabits(): Promise<{ today: string; habits: Array<{ currentStreak: number }> }> {
  const route = habitsRoutes.find((r) => r.method === 'GET' && r.path === '/habits')!
  const req = Readable.from([]) as unknown as IncomingMessage
  let body = ''
  const res = {
    statusCode: 0,
    setHeader() {},
    writeHead(status: number) {
      this.statusCode = status
      return this
    },
    end(chunk?: string) {
      if (chunk) body += chunk
    },
  } as unknown as ServerResponse
  await Promise.resolve(
    (route.handler as (a: IncomingMessage, b: ServerResponse, c: URL) => unknown)(
      req,
      res,
      new URL('http://localhost/habits'),
    ),
  )
  return JSON.parse(body)
}

/** The walk the route used before: consecutive logged days, ending today or yesterday. */
function consecutiveDayWalk(logDates: string[], today: string): number {
  const logged = new Set(logDates)
  let cursor = new Date(today)
  if (!logged.has(today)) cursor = new Date(cursor.getTime() - DAY_MS)
  let streak = 0
  while (logged.has(cursor.toISOString().slice(0, 10))) {
    streak++
    cursor = new Date(cursor.getTime() - DAY_MS)
  }
  return streak
}

describe('GET /habits reports the streak core computes', () => {
  it('counts a twice-a-week habit by its weeks, not by consecutive days', async () => {
    const createdAt = new Date(Date.now() - 20 * DAY_MS).toISOString()
    const [habit] = await db.insert(habits).values({ name: 'twice a week', createdAt }).returning()
    saveHabitPlan(habit!.id, { schedule: { type: 'timesPerWeek', times: 2 } }, createdAt.slice(0, 10))
    // Two days in each of the last two weeks, never two days in a row.
    const logged = [daysAgo(1), daysAgo(3), daysAgo(8), daysAgo(10)]
    await db
      .insert(habitLogs)
      .values(logged.map((date) => ({ habitId: habit!.id, date })))

    const body = await getHabits()
    const reported = body.habits.find((h) => (h as { name?: string }).name === 'twice a week')!
    const expected = computeHabitStreak(
      habitContextFor(createdAt, getHabitPlan(habit!.id)),
      logged.map((localDate) => ({ localDate, state: 'done' as const })),
      body.today,
    ).current

    // The old walk broke at the first gap, so the two rules disagree on this habit.
    expect(consecutiveDayWalk(logged, body.today)).not.toBe(expected)
    expect(reported.currentStreak).toBe(expected)
  })
})
