/**
 * optimizeAndPersistFsrs with `reschedule` replays every card's history after an await, then writes
 * the result. A review graded while the replay awaits must not be overwritten.
 */
import { describe, expect, it } from 'vitest'
import { initDb } from '../src/index'
import { optimizeAndPersistFsrs } from '../src/repos/fsrs'

const day = (n: number) => new Date(Date.UTC(2026, 11, n)).toISOString()

describe('optimizeAndPersistFsrs reschedule vs a review that lands during the replay', () => {
  it('keeps the schedule of a review graded while the replay awaits', async () => {
    const db = await initDb({ path: ':memory:' })
    const raw = db.$client
    raw.prepare("INSERT INTO decks (id, name, created_at) VALUES (1, 'D', ?)").run(day(1))
    raw
      .prepare(
        "INSERT INTO cards (id, deck_id, type, content, due, created_at, state, reps) VALUES (1, 1, 'basic', '{}', ?, ?, 0, 0)",
      )
      .run(day(1), day(1))
    const revlogCols = raw.prepare('PRAGMA table_info("revlog")').all() as {
      name: string
      type: string
      notnull: number
      dflt_value: string | null
    }[]
    const review = (d: number) => {
      const row: Record<string, unknown> = {
        id: Date.UTC(2026, 11, d),
        card_id: 1,
        rating: 3,
        reviewed_at: day(d),
        elapsed_days: 0,
      }
      for (const c of revlogCols)
        if (!(c.name in row) && c.notnull && c.dflt_value === null)
          row[c.name] = /INT|REAL|NUM/i.test(c.type) ? 0 : ''
      const names = Object.keys(row)
      raw
        .prepare(
          `INSERT INTO revlog (${names.join(',')}) VALUES (${names.map(() => '?').join(',')})`,
        )
        .run(...Object.values(row))
    }
    review(1)
    review(2)

    const p = optimizeAndPersistFsrs({ mode: 'reset', reschedule: true, db })
    // the person grades the card now, while the replay is pending
    review(7)
    raw
      .prepare('UPDATE cards SET reps = 3, due = ?, last_review = ? WHERE id = 1')
      .run('2027-01-20T00:00:00.000Z', day(7))
    await p

    const card = raw.prepare('SELECT reps, due, last_review FROM cards WHERE id = 1').get() as {
      reps: number
      due: string
      last_review: string
    }
    // three reviews are in the log, the last on 12-07, so the schedule must include it
    expect(card.reps).toBe(3)
    expect(card.due > day(7)).toBe(true)
    expect(card.last_review).toBe(day(7))
  })
})
