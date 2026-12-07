import { beforeAll, beforeEach, describe, expect, it, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { eventBus, type HubEventMap } from '@learning-hub/core'
import * as schema from '../src/schema'
import { initDb, type RawSqliteHandle } from '../src/index'
import {
  executeBatchReview,
  executeReview,
  REVIEW_TIME_MAX_BEHIND_MS,
  ValidationError,
} from '../src/review-service'

/**
 * The review path's clock and zone rules (#5653, #5654, #5655).
 *
 * The server decides when a review happened, the client only says where it is, and a value the client
 * can invent is never trusted as a boundary. Before the fix a single `POST /review` with
 * `today: "2099-01-01"` froze `streaks.last_active_date` until 2099 (every later review hit the
 * `key <= lastActiveDate` branch), minted a ~4e12 revlog id that poisoned the league cursor, and
 * stamped XP into a future day; and every streak bucketed by the UTC day whatever the learner's
 * clock said.
 */

// Hermetic DDL source: the canonical schema bootstrapped in memory through the
// production initDb pipeline. Never open the developer database
// (data/learning-hub.db) from tests — parallel vitest workers opening it
// concurrently race on the WAL sidecar files and intermittently fail with
// SQLITE_IOERR on Windows (zero-mutation invariant, docs/TEST_INFRA.md).
let ddlSource: RawSqliteHandle
beforeAll(async () => {
  ddlSource = (await initDb({ path: ':memory:' })).$client
})

function createTestDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  const ddls = ddlSource
    .prepare(
      "SELECT sql FROM sqlite_master WHERE type = ? AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'fts_%' AND sql IS NOT NULL",
    )
    .all('table')
    .map((r) => (r as { sql: string }).sql)
  for (const ddl of ddls) sqlite.exec(ddl)

  const db = drizzle(sqlite, { schema })
  db.insert(schema.userSettings)
    .values({
      id: 'default',
      desiredRetention: 0.9,
      theme: 'system',
      updatedAt: new Date().toISOString(),
    })
    .run()
  db.insert(schema.decks)
    .values({ id: 1, name: 'Default Deck', createdAt: new Date().toISOString() })
    .run()

  const now = new Date('2026-12-07T12:00:00.000Z')
  for (const cardId of [1, 2]) {
    db.insert(schema.cards)
      .values({
        id: cardId,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: `Front ${cardId}`, back: `Back ${cardId}` } },
        due: now.toISOString(),
        state: 0,
        stability: 0,
        difficulty: 0,
        reps: 0,
        lapses: 0,
        createdAt: now.toISOString(),
      })
      .run()
  }
  return db
}

/** Await a call that must be refused, and hand back the ValidationError it threw. */
async function refusal(call: Promise<unknown>): Promise<ValidationError> {
  try {
    await call
  } catch (error) {
    if (error instanceof ValidationError) return error
    throw error
  }
  throw new Error('expected a ValidationError, the call resolved')
}

describe('review time is the server clock (#5653)', () => {
  let db: ReturnType<typeof createTestDb>

  beforeEach(() => {
    db = createTestDb()
  })

  it('refuses a review dated far in the future and writes nothing', async () => {
    const now = new Date('2026-12-07T12:00:00.000Z')
    const error = await refusal(
      executeReview(
        { cardId: 1, grade: 3, today: '2099-01-01T00:00:00Z' },
        { db: db as never, now },
      ),
    )
    expect(error.code).toBe('review_time_out_of_range')

    // The whole point: nothing reached the tables that made the old bug permanent.
    expect(db.select().from(schema.revlog).all()).toHaveLength(0)
    expect(db.select().from(schema.streaks).all()).toHaveLength(0)
    expect(db.select().from(schema.xpEvents).all()).toHaveLength(0)
    expect(db.select().from(schema.cards).all()[0]!.lastReview).toBeNull()
  })

  it('refuses a review older than the window the offline queue would replay', async () => {
    const now = new Date('2026-12-07T12:00:00.000Z')
    const tooOld = new Date(now.getTime() - REVIEW_TIME_MAX_BEHIND_MS - 60_000).toISOString()
    const error = await refusal(
      executeReview({ cardId: 1, grade: 3, today: tooOld }, { db: db as never, now }),
    )
    expect(error.code).toBe('review_time_out_of_range')
    expect(db.select().from(schema.revlog).all()).toHaveLength(0)
  })

  it('accepts a review inside the window and records the client time on the row', async () => {
    const at = new Date(Date.now() - 60_000)
    const result = await executeReview({ cardId: 1, grade: 3, today: at }, { db: db as never })
    expect(result.revlog.reviewedAt).toBe(at.toISOString())
    expect(result.revlog.id).toBe(at.getTime())
  })

  it('refuses a batch that carries one out-of-window date, before any row is written', async () => {
    const now = new Date('2026-12-07T12:00:00.000Z')
    const error = await refusal(
      executeBatchReview(
        [
          { cardId: 1, grade: 3 },
          { cardId: 2, grade: 3, today: '2099-01-01T00:00:00Z' },
        ],
        { db: db as never, now },
      ),
    )
    expect(error.code).toBe('review_time_out_of_range')
    expect(db.select().from(schema.revlog).all()).toHaveLength(0)
  })
})

describe('the streak runs on the learner calendar (#5654)', () => {
  let db: ReturnType<typeof createTestDb>

  beforeEach(() => {
    db = createTestDb()
  })

  it('buckets by the client offset: 01:30 in Cairo is the next day, not the UTC one', async () => {
    // 2026-12-07T23:30Z is 2026-12-08 01:30 in Cairo (UTC+2), which getTimezoneOffset writes as -120.
    const now = new Date('2026-12-07T23:30:00.000Z')
    const result = await executeReview(
      { cardId: 1, grade: 3, zoneOffsetMinutes: -120 },
      { db: db as never, now },
    )
    expect(result.streak.lastActiveDate).toBe('2026-12-08')
    expect(db.select().from(schema.streaks).all()[0]!.lastActiveDate).toBe('2026-12-08')
    // The offset is auditable on the row the day was derived from (TZX-001.6).
    expect(result.revlog.zoneOffsetMinutes).toBe(-120)
  })

  it('keeps the UTC bucket when the caller has no offset, and records that it had none', async () => {
    const now = new Date('2026-12-07T23:30:00.000Z')
    const result = await executeReview({ cardId: 1, grade: 3 }, { db: db as never, now })
    expect(result.streak.lastActiveDate).toBe('2026-12-07')
    expect(result.revlog.zoneOffsetMinutes).toBeNull()
  })

  it('refuses an offset that is not a real zone', async () => {
    const now = new Date('2026-12-07T12:00:00.000Z')
    const error = await refusal(
      executeReview({ cardId: 1, grade: 3, zoneOffsetMinutes: 900 }, { db: db as never, now }),
    )
    expect(error.code).toBe('tz_offset_out_of_range')
    expect(db.select().from(schema.revlog).all()).toHaveLength(0)
  })

  it('counts two local days that fall inside one UTC day as two days', async () => {
    // 03:00 Cairo on 12-07 and 01:30 Cairo on 12-08 are the same UTC date. Bucketing by UTC made the
    // second review a repeat of the first (no increment); bucketing by the learner's day does not.
    const first = new Date('2026-12-07T01:00:00.000Z') // 03:00 Cairo, 12-07
    const second = new Date('2026-12-07T23:30:00.000Z') // 01:30 Cairo, 12-08
    const a = await executeReview(
      { cardId: 1, grade: 3, zoneOffsetMinutes: -120 },
      { db: db as never, now: first },
    )
    const b = await executeReview(
      { cardId: 2, grade: 3, zoneOffsetMinutes: -120 },
      { db: db as never, now: second },
    )
    expect(a.streak.lastActiveDate).toBe('2026-12-07')
    expect(b.streak.lastActiveDate).toBe('2026-12-08')
    expect(b.streak.current).toBe(2)
  })
})

describe('streak events publish the committed state (#5655)', () => {
  const cleanups: (() => void)[] = []

  afterEach(() => {
    while (cleanups.length) cleanups.pop()!()
  })

  it('a batch that crosses midnight publishes the last result, not the first', async () => {
    const db = createTestDb()
    const updates: HubEventMap['streak.updated'][] = []
    cleanups.push(eventBus.on('streak.updated', (p) => updates.push({ ...p })))

    const now = new Date('2026-12-08T23:59:00.000Z')
    const results = await executeBatchReview(
      [
        { cardId: 1, grade: 3, today: new Date('2026-12-08T23:58:00.000Z') },
        { cardId: 2, grade: 3, today: new Date('2026-12-09T00:00:30.000Z') },
      ],
      { db: db as never, now },
    )

    // The committed row says two days; the first result still said one.
    expect(results[0]!.streak.current).toBe(1)
    expect(results[1]!.streak.current).toBe(2)
    expect(updates.at(-1)).toEqual({ current: 2, best: 2 })
    expect(db.select().from(schema.streaks).all()[0]!.current).toBe(2)
  })
})
