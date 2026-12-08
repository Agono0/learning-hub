import { beforeAll, describe, it, expect, beforeEach } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { eq } from 'drizzle-orm'
import * as schema from '../src/schema'
import { initDb, type RawSqliteHandle } from '../src/index'
import {
  executeReview,
  executeBatchReview,
  CardNotFoundError,
  ValidationError,
} from '../src/review-service'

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

  for (const ddl of ddls) {
    sqlite.exec(ddl)
  }

  const db = drizzle(sqlite, { schema })

  // Seed default settings and deck
  db.insert(schema.userSettings)
    .values({
      id: 'default',
      desiredRetention: 0.9,
      theme: 'system',
      updatedAt: new Date().toISOString(),
    })
    .run()

  db.insert(schema.decks)
    .values({
      id: 1,
      name: 'Default Deck',
      createdAt: new Date().toISOString(),
    })
    .run()

  return { sqlite, db }
}

describe('canonical review-service', () => {
  let testDb: ReturnType<typeof createTestDb>['db']

  beforeEach(() => {
    testDb = createTestDb().db
  })

  it('T1: executes review on new card, advancing FSRS state and awarding XP', async () => {
    const now = new Date('2026-11-04T12:00:00.000Z')

    // Create new card (state 0)
    testDb
      .insert(schema.cards)
      .values({
        id: 1,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'What is SQLite?', back: 'Embedded database' } },
        due: now.toISOString(),
        state: 0,
        stability: 0,
        difficulty: 0,
        reps: 0,
        lapses: 0,
        createdAt: now.toISOString(),
      })
      .run()

    const result = await executeReview(
      {
        cardId: 1,
        grade: 3, // Good
        confidence: 1, // Confident
        timeMs: 4000,
        today: now,
      },
      { db: testDb, now },
    )

    // Card should advance
    expect(result.card.state).toBeGreaterThan(0)
    expect(result.card.reps).toBe(1)
    expect(result.card.stability).toBeGreaterThan(0)
    expect(result.preReview.state).toBe(0)

    // Revlog should be recorded
    expect(result.revlog.rating).toBe(3)
    expect(result.revlog.state).toBe(0) // Anki pre-review state
    expect(result.revlog.confidence).toBe(1)
    expect(result.revlog.retrievability).toBeNull() // New card has no prior stability

    // XP: 2 (review base) + 5 (confidence bonus) = 7 XP
    expect(result.xpEarned).toBe(7)

    // Streak initialized
    expect(result.streak.current).toBe(1)
    expect(result.streak.best).toBe(1)
    expect(result.streak.lastActiveDate).toBe('2026-11-04')

    // Verify DB persistence
    const savedCard = testDb.select().from(schema.cards).where(eq(schema.cards.id, 1)).get()
    expect(savedCard?.reps).toBe(1)
    const savedLogs = testDb.select().from(schema.revlog).where(eq(schema.revlog.cardId, 1)).all()
    expect(savedLogs).toHaveLength(1)
    const savedXp = testDb.select().from(schema.xpEvents).all()
    expect(savedXp).toHaveLength(1)
    expect(savedXp[0]?.amount).toBe(7)
  })

  it('T2: DEF-001 streak preservation: increments existing current and preserves best streak', async () => {
    const now = new Date('2026-11-04T12:00:00.000Z')

    // Pre-seed streak
    testDb
      .insert(schema.streaks)
      .values({
        id: 1,
        current: 10,
        best: 15,
        lastActiveDate: '2026-11-03',
        freezes: 2,
        weekendAmulet: false,
        updatedAt: '2026-11-03T12:00:00.000Z',
      })
      .run()

    testDb
      .insert(schema.cards)
      .values({
        id: 1,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'Q', back: 'A' } },
        due: now.toISOString(),
        createdAt: now.toISOString(),
      })
      .run()

    const result = await executeReview(
      { cardId: 1, grade: 3, confidence: 1, today: now },
      { db: testDb, now },
    )

    // DEF-001 assertion: current is incremented to 11 (NOT reset to 1), best is preserved at 15
    expect(result.streak.current).toBe(11)
    expect(result.streak.best).toBe(15)
    expect(result.streak.freezes).toBe(2)
    expect(result.streak.lastActiveDate).toBe('2026-11-04')

    const dbStreak = testDb.select().from(schema.streaks).get()
    expect(dbStreak?.current).toBe(11)
    expect(dbStreak?.best).toBe(15)
    expect(dbStreak?.freezes).toBe(2)
  })

  it('T2b: consecutive afternoon review does not consume freeze even with freezes = 0', async () => {
    const now = new Date('2026-11-04T16:00:00.000Z')

    // Pre-seed streak with 0 freezes
    testDb
      .insert(schema.streaks)
      .values({
        id: 1,
        current: 10,
        best: 15,
        lastActiveDate: '2026-11-03',
        freezes: 0,
        weekendAmulet: false,
        updatedAt: '2026-11-03T16:00:00.000Z',
      })
      .run()

    testDb
      .insert(schema.cards)
      .values({
        id: 1,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'Q', back: 'A' } },
        due: now.toISOString(),
        createdAt: now.toISOString(),
      })
      .run()

    const result = await executeReview(
      { cardId: 1, grade: 3, confidence: 1, today: now },
      { db: testDb, now },
    )

    // Consecutive afternoon review increments current to 11 and does not reset to 1
    expect(result.streak.current).toBe(11)
    expect(result.streak.best).toBe(15)
    expect(result.streak.freezes).toBe(0)
    expect(result.streak.lastActiveDate).toBe('2026-11-04')
  })

  it('T3: DEF-001 streak broken: resets current to 1 but preserves historical best streak', async () => {
    const now = new Date('2026-11-04T12:00:00.000Z')

    // Pre-seed broken streak (missed 5 days)
    testDb
      .insert(schema.streaks)
      .values({
        id: 1,
        current: 10,
        best: 25,
        lastActiveDate: '2026-10-25',
        freezes: 0,
        weekendAmulet: false,
        updatedAt: '2026-10-25T12:00:00.000Z',
      })
      .run()

    testDb
      .insert(schema.cards)
      .values({
        id: 1,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'Q', back: 'A' } },
        due: now.toISOString(),
        createdAt: now.toISOString(),
      })
      .run()

    const result = await executeReview(
      { cardId: 1, grade: 3, confidence: 1, today: now },
      { db: testDb, now },
    )

    // Current resets to 1, but historical best remains 25
    expect(result.streak.current).toBe(1)
    expect(result.streak.best).toBe(25)
  })

  it('T4: transaction atomicity: rolls back all tables on error', async () => {
    // Attempt review on non-existent card
    await expect(executeReview({ cardId: 9999, grade: 3 }, { db: testDb })).rejects.toThrow(
      CardNotFoundError,
    )

    // Verify zero mutations
    const revlogs = testDb.select().from(schema.revlog).all()
    expect(revlogs).toHaveLength(0)
    const xp = testDb.select().from(schema.xpEvents).all()
    expect(xp).toHaveLength(0)
    const streaks = testDb.select().from(schema.streaks).all()
    expect(streaks).toHaveLength(0)
  })

  it('T5: Feature 10 retrievability telemetry: computes forgetting curve on review', async () => {
    const now = new Date('2026-11-04T12:00:00.000Z')
    const lastReview = new Date('2026-10-30T12:00:00.000Z') // 5 days ago

    // Mature card with stability = 5, difficulty = 5
    testDb
      .insert(schema.cards)
      .values({
        id: 2,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'Q', back: 'A' } },
        due: now.toISOString(),
        state: 2, // Review state
        stability: 5.0,
        difficulty: 5.0,
        lastReview: lastReview.toISOString(),
        createdAt: lastReview.toISOString(),
      })
      .run()

    const result = await executeReview(
      { cardId: 2, grade: 3, confidence: 1, today: now },
      { db: testDb, now },
    )

    // At elapsedDays = 5 and stability = 5, retrievability target is ~0.9
    expect(result.retrievability).toBeDefined()
    expect(typeof result.retrievability).toBe('number')
    expect(result.retrievability!).toBeGreaterThan(0.8)
    expect(result.retrievability!).toBeLessThanOrEqual(1.0)
    expect(result.retrievability!).toBe(0.9)

    // Verify persisted in revlog
    const log = testDb.select().from(schema.revlog).where(eq(schema.revlog.cardId, 2)).get()
    expect(log?.retrievability).toBe(0.9)
  })

  it('T6: DEF-005 skill mastery & Elo updates when card is linked to skillId', async () => {
    const now = new Date('2026-11-04T12:00:00.000Z')

    testDb
      .insert(schema.skills)
      .values({
        id: 42,
        name: 'Quantum Mechanics',
        createdAt: now.toISOString(),
      })
      .run()

    testDb
      .insert(schema.mastery)
      .values({
        id: 1,
        skillId: 42,
        elo: 1000,
        pKnown: 0.2,
        attempts: 4,
        correct: 3,
        updatedAt: now.toISOString(),
      })
      .run()

    testDb
      .insert(schema.cards)
      .values({
        id: 3,
        deckId: 1,
        skillId: 42,
        type: 'basic',
        content: { basic: { front: 'Schrödinger eq', back: 'H psi = E psi' } },
        due: now.toISOString(),
        createdAt: now.toISOString(),
      })
      .run()

    const result = await executeReview(
      { cardId: 3, grade: 4, confidence: 1, today: now },
      { db: testDb, now },
    )

    // Elo result present
    expect(result.elo).toBeDefined()
    expect(result.elo?.skillId).toBe(42)
    expect(result.elo?.ratingAfter).toBeGreaterThan(1000)
    expect(result.newElo).toBe(result.elo?.ratingAfter)

    // Check DB mastery
    const updatedMastery = testDb
      .select()
      .from(schema.mastery)
      .where(eq(schema.mastery.skillId, 42))
      .get()
    expect(updatedMastery?.attempts).toBe(5)
    expect(updatedMastery?.correct).toBe(4)
    expect(updatedMastery?.elo).toBe(result.elo?.ratingAfter)
    expect(updatedMastery?.pKnown).toBeGreaterThan(0.2)

    // Check Elo events table
    const events = testDb
      .select()
      .from(schema.eloEvents)
      .where(eq(schema.eloEvents.skillId, 42))
      .all()
    expect(events).toHaveLength(1)
  })

  it('T7: executeBatchReview executes multiple cards atomically in a single transaction', async () => {
    const now = new Date('2026-11-04T12:00:00.000Z')

    testDb
      .insert(schema.cards)
      .values({
        id: 10,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'C10', back: 'A10' } },
        due: now.toISOString(),
        createdAt: now.toISOString(),
      })
      .run()

    testDb
      .insert(schema.cards)
      .values({
        id: 11,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'C11', back: 'A11' } },
        due: now.toISOString(),
        createdAt: now.toISOString(),
      })
      .run()

    const results = await executeBatchReview(
      [
        { cardId: 10, grade: 3, confidence: 1 },
        { cardId: 11, grade: 4, confidence: 1 },
      ],
      { db: testDb, now },
    )

    expect(results).toHaveLength(2)
    expect(results[0]?.card.id).toBe(10)
    expect(results[1]?.card.id).toBe(11)

    // Revlog IDs must be unique
    expect(results[0]?.revlog.id).not.toBe(results[1]?.revlog.id)

    // Two revlogs in DB
    const allLogs = testDb.select().from(schema.revlog).all()
    expect(allLogs).toHaveLength(2)
  })

  it('T8: executeBatchReview rolls back all cards if any review fails in the batch', async () => {
    const now = new Date('2026-11-04T12:00:00.000Z')

    testDb
      .insert(schema.cards)
      .values({
        id: 20,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'C20', back: 'A20' } },
        due: now.toISOString(),
        createdAt: now.toISOString(),
      })
      .run()

    // Batch contains 1 valid card (20) and 1 non-existent card (999)
    await expect(
      executeBatchReview(
        [
          { cardId: 20, grade: 3, confidence: 1 },
          { cardId: 999, grade: 3, confidence: 1 },
        ],
        { db: testDb, now },
      ),
    ).rejects.toThrow(CardNotFoundError)

    // Atomic guarantee: card 20 must NOT have been updated, revlogs must be 0
    const card20 = testDb.select().from(schema.cards).where(eq(schema.cards.id, 20)).get()
    expect(card20?.reps).toBe(0)
    expect(card20?.state).toBe(0)

    const allLogs = testDb.select().from(schema.revlog).all()
    expect(allLogs).toHaveLength(0)
  })

  it('T9: rejects invalid inputs with ValidationError', async () => {
    await expect(executeReview({ cardId: 0, grade: 3 }, { db: testDb })).rejects.toThrow(
      ValidationError,
    )

    // Untyped callers (MCP, CLI, HTTP) can send any number: the type forbids
    // grade 5, and the service must still reject it at runtime.
    const outOfRange = { cardId: 1, grade: 5 }
    await expect(
      // @ts-expect-error grade must be 1-4
      executeReview(outOfRange, { db: testDb }),
    ).rejects.toThrow(ValidationError)
  })
})

/**
 * One schedule per seat (#6794).
 *
 * The card's ten scheduling columns are the install's own schedule. A member's grade writes the
 * member's row and must not move them, because moving them is the shared queue this row removes; a
 * caller with no seat at all - a script, the CLI - is the install acting as itself and still moves
 * them, because every reader that has not been converted reads them.
 */
describe('per-seat schedules (#6794)', () => {
  const NOW = new Date('2026-11-04T12:00:00.000Z')

  function seedCard(db: ReturnType<typeof createTestDb>['db']) {
    db.insert(schema.cards)
      .values({
        id: 1,
        deckId: 1,
        type: 'basic',
        content: { basic: { front: 'What is SQLite?', back: 'Embedded database' } },
        due: NOW.toISOString(),
        // Already reviewed by the install: state 2 with a real stability.
        state: 2,
        stability: 12.5,
        difficulty: 5,
        reps: 4,
        lapses: 0,
        lastReview: '2026-11-01T12:00:00.000Z',
        createdAt: NOW.toISOString(),
      })
      .run()
  }

  /** Two active seats, which is what makes the install multi-seat. */
  function seedTwoSeats(db: ReturnType<typeof createTestDb>['db']) {
    db.insert(schema.workspaces)
      .values({
        id: 'ws-1',
        name: 'Workspace',
        slug: 'workspace',
        createdBy: 'seat-a',
        createdWith: {},
        state: 'active',
        createdAt: NOW.toISOString(),
      } as never)
      .run()
    db.insert(schema.workspaceMembers)
      .values([
        {
          id: 'm-1',
          workspaceId: 'ws-1',
          email: 'a@example.com',
          displayName: 'A',
          role: 'editor',
          state: 'active',
        },
        {
          id: 'm-2',
          workspaceId: 'ws-1',
          email: 'b@example.com',
          displayName: 'B',
          role: 'editor',
          state: 'active',
        },
      ] as never)
      .run()
  }

  it('a seat grades into its own row and leaves the card, and a caller with no seat moves the card', async () => {
    const { db } = createTestDb()
    seedCard(db)

    const seatGrade = await executeReview(
      { cardId: 1, grade: 3, confidence: 1, actorId: 'seat-a' },
      { db, now: NOW },
    )
    const rows = db.select().from(schema.cardLearnerState).all()
    expect(rows).toHaveLength(1)
    expect(rows[0]?.learnerId).toBe('seat-a')
    expect(rows[0]?.reps).toBe(5)
    // The grade the seat saw is its own row's, and the card's columns did not move: no owner row
    // exists on this install, so no seat is the install's own.
    expect(seatGrade.card.reps).toBe(5)
    expect(db.select().from(schema.cards).get()?.reps).toBe(4)

    // A caller with no seat is the install acting as itself, so the card's columns move and no
    // seat row is written for it.
    const scriptGrade = await executeReview({ cardId: 1, grade: 3 }, { db, now: NOW })
    expect(scriptGrade.card.reps).toBe(5)
    expect(db.select().from(schema.cards).get()?.reps).toBe(5)
    expect(db.select().from(schema.cardLearnerState).all()).toHaveLength(1)
  })

  it('seeds a single-seat install from the card, and starts a second seat new', async () => {
    const { db } = createTestDb()
    seedCard(db)

    // One seat on the install: the card's state is that person's history, so their first row
    // continues it rather than resetting to new.
    const solo = await executeReview({ cardId: 1, grade: 3, actorId: 'seat-a' }, { db, now: NOW })
    expect(solo.preReview.state).toBe(2)
    expect(db.select().from(schema.cardLearnerState).all()[0]?.state).toBeGreaterThan(0)

    // Two seats on the same install: the card's blended state is nobody's memory, so a seat's first
    // row starts new and its pre-review state says so.
    seedTwoSeats(db)
    const second = await executeReview({ cardId: 1, grade: 3, actorId: 'seat-b' }, { db, now: NOW })
    expect(second.preReview.state).toBe(0)
  })
})
