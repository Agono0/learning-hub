import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { XP_REWARDS } from '@learning-hub/core'
import {
  checkinHabit,
  createHabit,
  habitLogs,
  habits,
  initDb,
  setDb,
  streaks,
  updateHabit,
  xpEvents,
  type LearningHubDB,
} from '../src/index'

/**
 * Habit check-ins are bounded to a day the learner can still be in (#5657).
 *
 * The unique key is (habit, date) and every distinct date paid a full `XP_REWARDS.habit` award with
 * no cap, so a client could farm XP by naming a different date each time - past years, future years,
 * even `2026-02-30` - and an archived habit kept accepting check-ins. The day now has to be the
 * caller's own local day or the one before it.
 */

let db: LearningHubDB

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-habits-window-'))
  db = await initDb({ path: join(tmp, 'habits-window.db') })
  setDb(db)
})

beforeEach(() => {
  db.delete(habitLogs).run()
  db.delete(habits).run()
  db.delete(xpEvents).run()
  db.delete(streaks).run()
})

afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

const NOW = new Date('2026-12-07T10:00:00.000Z')
const TODAY = '2026-12-07'

describe('habit check-in window', () => {
  it('accepts today and yesterday', () => {
    const habit = createHabit({ name: 'Stretch' }, { db })

    const today = checkinHabit({ habitId: habit.id, date: TODAY, today: TODAY, now: NOW, db })
    expect(today.outOfWindow).toBeUndefined()
    expect(today.xpAwarded).toBe(XP_REWARDS.habit)

    const yesterday = checkinHabit({
      habitId: habit.id,
      date: '2026-12-06',
      today: TODAY,
      now: NOW,
      db,
    })
    expect(yesterday.outOfWindow).toBeUndefined()
    expect(yesterday.xpAwarded).toBe(XP_REWARDS.habit)
  })

  it('refuses a date older than yesterday, a future date, and an impossible day', () => {
    const habit = createHabit({ name: 'reading' }, { db })

    for (const date of ['2026-12-05', '2025-01-01', '2026-12-08', '2099-01-01', '2026-02-30']) {
      const res = checkinHabit({ habitId: habit.id, date, today: TODAY, now: NOW, db })
      expect({ date, outOfWindow: res.outOfWindow }).toEqual({ date, outOfWindow: true })
      expect(res.xpAwarded).toBe(0)
    }

    // Nothing reached the log or the XP ledger.
    expect(db.select().from(habitLogs).all()).toHaveLength(0)
    expect(db.select().from(xpEvents).all()).toHaveLength(0)
  })

  it('refuses a check-in on an archived habit', () => {
    const habit = createHabit({ name: 'Cold shower' }, { db })
    updateHabit(habit.id, { archived: true }, { db })

    const res = checkinHabit({ habitId: habit.id, date: TODAY, today: TODAY, now: NOW, db })
    expect(res.archived).toBe(true)
    expect(res.xpAwarded).toBe(0)
    expect(db.select().from(habitLogs).all()).toHaveLength(0)
  })

  it('pays one award per day and nothing for a repeat', () => {
    const habit = createHabit({ name: 'journaling' }, { db })
    checkinHabit({ habitId: habit.id, date: '2026-12-06', today: TODAY, now: NOW, db })
    checkinHabit({ habitId: habit.id, date: TODAY, today: TODAY, now: NOW, db })
    const repeat = checkinHabit({ habitId: habit.id, date: TODAY, today: TODAY, now: NOW, db })

    expect(repeat.alreadyDone).toBe(true)
    expect(repeat.xpAwarded).toBe(0)
    const total = db
      .select()
      .from(xpEvents)
      .all()
      .reduce((sum, row) => sum + row.amount, 0)
    expect(total).toBe(2 * XP_REWARDS.habit)
  })

  it('records streak activity on the day the check-in names, not the wall clock', () => {
    const habit = createHabit({ name: 'Walk' }, { db })
    checkinHabit({ habitId: habit.id, date: '2026-12-06', today: TODAY, now: NOW, db })

    const [row] = db.select().from(streaks).all()
    expect(row!.lastActiveDate).toBe('2026-12-06')
    // ...while the row is stamped with the wall clock it was written at.
    expect(row!.updatedAt).toBe(NOW.toISOString())
  })
})
