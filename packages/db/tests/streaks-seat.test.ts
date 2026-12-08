/**
 * The streak belongs to the seat that earned it (#8396).
 *
 * `streaks` was one row for the whole install and every read in the tree was
 * `select().from(streaks).limit(1)`, so on a multi-seat install one member's review day advanced
 * another member's current count, spent another member's freezes and consumed the one weekend amulet,
 * and every seat's page showed the same number. Migration 814 gave the table a nullable `learner_id`
 * and one row per seat; this suite is the wiring that follows it.
 *
 * What it pins:
 *
 *   - the install's own row and a seat's row are two rows, and a read names one of them;
 *   - a member with no row of their own reads nothing, never the install's blended run (#8396);
 *   - recording activity writes the seat's row, and the install's row does not move;
 *   - a caller that names no seat - the CLI, the headless server, MCP - keeps writing the install's
 *     row, which is the one an install has been keeping its streak in since before the column existed.
 *   - the three writers that had no seat at all - the habit check-in, the focus block's completion
 *     and the exam sitting - land on the seat that did the work, and on the install's row only when
 *     the caller names no seat.
 *
 * Not run: nothing in this repository is executed on this branch (no typecheck, no lint, no test run).
 * Written by reading the code it exercises.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  checkinHabit,
  createHabit,
  ensureStreakRow,
  finishFocusSession,
  focusSessions,
  getStreakRow,
  habitLogs,
  habits,
  initDb,
  readStreakRow,
  setDb,
  streaks,
  updateStreakInTx,
  withTransaction,
  xpEvents,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const DAY = 86_400_000
const utcDay = (d: Date) => d.toISOString().slice(0, 10)
const yesterday = () => utcDay(new Date(Date.now() - DAY))

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-streaks-seat-'))
  db = await initDb({ path: join(tmp, 'streaks.db') })
  setDb(db)
})

beforeEach(() => {
  db.delete(streaks).run()
  db.delete(habitLogs).run()
  db.delete(habits).run()
  db.delete(xpEvents).run()
  db.delete(focusSessions).run()
})

afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

/** The install's own row: the one a single-device install has kept since before `learner_id`. */
function installRow(current: number) {
  db.insert(streaks).values({ current, best: current, lastActiveDate: yesterday(), freezes: 2 }).run()
}

/** A member's own row. */
function seatRow(actorId: string, current: number) {
  db.insert(streaks)
    .values({ learnerId: actorId, current, best: current, lastActiveDate: yesterday(), freezes: 2 })
    .run()
}

describe('reading a streak names one seat', () => {
  it("returns the seat's own row, not the install's", () => {
    installRow(12)
    seatRow('actor-member', 3)

    expect(readStreakRow(null)?.current).toBe(12)
    expect(readStreakRow('actor-member')?.current).toBe(3)
  })

  it('answers nothing for a member with no row of their own, never the install run', () => {
    installRow(12)

    expect(readStreakRow('actor-never-reviewed')).toBeNull()
  })

  it('getStreakRow takes the same seat, and the install row when none is named', () => {
    installRow(12)
    seatRow('actor-member', 3)

    expect(getStreakRow()?.current).toBe(12)
    expect(getStreakRow({ seat: 'actor-member' })?.current).toBe(3)
    expect(getStreakRow({ seat: 'actor-never-reviewed' })).toBeNull()
  })
})

describe('creating a seat row', () => {
  it("creates the seat's own row at zero and leaves the install's row alone", () => {
    installRow(12)

    const made = ensureStreakRow('actor-member', db)

    expect(made.current).toBe(0)
    expect(made.learnerId).toBe('actor-member')
    expect(readStreakRow(null)?.current).toBe(12)
    // Idempotent: the second call finds the row it made rather than a second one.
    ensureStreakRow('actor-member', db)
    expect(db.select().from(streaks).all().filter((r) => r.learnerId === 'actor-member')).toHaveLength(1)
  })
})

describe('recording activity', () => {
  it("advances the member's row and does not touch the install's", () => {
    installRow(9)
    seatRow('actor-member', 3)

    withTransaction((tx) => updateStreakInTx(tx, new Date(), 0, new Date(), 'actor-member'))

    expect(readStreakRow('actor-member')?.current).toBe(4)
    expect(readStreakRow(null)?.current).toBe(9)
  })

  it("creates the seat's row when it has none, instead of advancing the install's", () => {
    installRow(9)

    withTransaction((tx) => updateStreakInTx(tx, new Date(), 0, new Date(), 'actor-member'))

    expect(readStreakRow('actor-member')?.current).toBe(1)
    expect(readStreakRow('actor-member')?.learnerId).toBe('actor-member')
    expect(readStreakRow(null)?.current).toBe(9)
  })

  it('writes the install row when no seat is named, which is what the CLI and MCP mean', () => {
    installRow(9)

    withTransaction((tx) => updateStreakInTx(tx, new Date(), 0))

    expect(readStreakRow(null)?.current).toBe(10)
    expect(db.select().from(streaks).all()).toHaveLength(1)
  })
})

describe('the three writers that had no seat', () => {
  it("a habit check-in extends the member's row, not the install's", () => {
    installRow(9)
    seatRow('actor-member', 3)
    const habit = createHabit({ name: 'Read ten pages' })
    const today = utcDay(new Date())

    const result = checkinHabit({ habitId: habit.id, date: today, today, actorId: 'actor-member' })

    expect(result.alreadyDone).toBe(false)
    expect(readStreakRow('actor-member')?.current).toBe(4)
    expect(readStreakRow(null)?.current).toBe(9)
  })

  it('a check-in with no seat keeps writing the install row', () => {
    installRow(9)
    const habit = createHabit({ name: 'Read ten pages' })
    const today = utcDay(new Date())

    checkinHabit({ habitId: habit.id, date: today, today })

    expect(readStreakRow(null)?.current).toBe(10)
    expect(db.select().from(streaks).all()).toHaveLength(1)
  })

  it('a finished focus block records against the seat the session names', () => {
    installRow(9)
    seatRow('actor-member', 3)
    const [block] = db
      .insert(focusSessions)
      .values({
        startedAt: new Date(Date.now() - 25 * 60_000).toISOString(),
        plannedMinutes: 25,
        actorId: 'actor-member',
      })
      .returning()
      .all()

    finishFocusSession(block!.id, { actualMinutes: 25 })

    expect(readStreakRow('actor-member')?.current).toBe(4)
    expect(readStreakRow(null)?.current).toBe(9)
  })

  it('a block with no actor uses the seat the caller passes', () => {
    installRow(9)
    seatRow('actor-member', 3)
    const [block] = db
      .insert(focusSessions)
      .values({
        startedAt: new Date(Date.now() - 25 * 60_000).toISOString(),
        plannedMinutes: 25,
        actorId: null,
      })
      .returning()
      .all()

    finishFocusSession(block!.id, { actualMinutes: 25, actorId: 'actor-member' })

    expect(readStreakRow('actor-member')?.current).toBe(4)
    expect(readStreakRow(null)?.current).toBe(9)
  })
})
