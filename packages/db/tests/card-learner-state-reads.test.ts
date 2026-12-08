/**
 * The reads that make a member's queue their own (#6794).
 *
 * Step 1 landed the row and the write path; nothing read it, so a member's grade moved a schedule no
 * surface consulted. These tests pin the three answers the reads have to get right: whose due date
 * the filter uses, what a card with no row for the seat counts as, and whose last review is the
 * hypercorrection signal.
 */
import { beforeAll, describe, it, expect } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { initDb, type RawSqliteHandle } from '../src/index'
import { dueQueue } from '../src/repos/fsrs'
import { getDueCardCount } from '../src/repos/stats'
import { latestActiveRevlogByCard } from '../src/repos/review-recent'
import { writeSeatBury } from '../src/repos/card-learner-state'
import { undoCardReview } from '../src/repos/fsrs'
import { getLatestCardAttemptImage, logCardAttemptImage } from '../src/repos/visual'
import { executeReview } from '../src/review-service'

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
  return { sqlite, db }
}

const NOW = new Date('2026-11-04T12:00:00.000Z')
const DAY = 86_400_000

type TestDb = ReturnType<typeof createTestDb>['db']

function seedCard(db: TestDb, id: number, due: string) {
  db.insert(schema.cards)
    .values({
      id,
      deckId: 1,
      type: 'basic',
      content: { basic: { front: `front ${id}`, back: `back ${id}` } },
      due,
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

/** One workspace with `seats` active members, which is what decides the seed rule. */
function seedSeats(db: TestDb, seats: number) {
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
    .values(
      Array.from({ length: seats }, (_, i) => ({
        id: `m-${i + 1}`,
        workspaceId: 'ws-1',
        email: `seat-${i + 1}@example.com`,
        displayName: `Seat ${i + 1}`,
        role: 'editor',
        state: 'active',
      })) as never,
    )
    .run()
}

describe('per-seat schedule reads (#6794)', () => {
  it('a card the install scheduled months out is new for a member on a multi-seat install', () => {
    const { db } = createTestDb()
    seedSeats(db, 2)
    seedCard(db, 1, new Date(NOW.getTime() + 90 * DAY).toISOString())

    // The install's own queue does not have it: nothing is due.
    expect(dueQueue({ db, now: NOW })).toHaveLength(0)
    // The member has never seen it, so for them it is due now - and it has to survive the filter,
    // which is the half of the overlay that cannot happen after the query.
    expect(dueQueue({ db, now: NOW, seat: 'seat-a' }).map((c) => c.id)).toEqual([1])
    expect(getDueCardCount({ database: db, now: NOW, seat: 'seat-a' })).toBe(1)
    expect(getDueCardCount({ database: db, now: NOW })).toBe(0)
  })

  it("a seat's own due date decides its queue, not the card's", () => {
    const { db } = createTestDb()
    seedSeats(db, 2)
    seedCard(db, 1, NOW.toISOString())
    db.insert(schema.cardLearnerState)
      .values({
        cardId: 1,
        learnerId: 'seat-a',
        due: new Date(NOW.getTime() + 30 * DAY).toISOString(),
        stability: 40,
        difficulty: 5,
        elapsedDays: 3,
        scheduledDays: 30,
        reps: 9,
        lapses: 0,
        state: 2,
        lastReview: NOW.toISOString(),
        learningStep: 0,
      })
      .run()

    expect(dueQueue({ db, now: NOW, seat: 'seat-a' })).toHaveLength(0)
    expect(dueQueue({ db, now: NOW }).map((c) => c.id)).toEqual([1])
    expect(getDueCardCount({ database: db, now: NOW, seat: 'seat-a' })).toBe(0)
    // The row the session shows carries the seat's numbers, not the card's.
    const [card] = dueQueue({ db, now: NOW })
    expect(card?.reps).toBe(4)
  })

  it('an install with one seat reads the card, so its own queue does not change', () => {
    const { db } = createTestDb()
    seedSeats(db, 1)
    seedCard(db, 1, NOW.toISOString())

    expect(dueQueue({ db, now: NOW, seat: 'seat-a' }).map((c) => c.id)).toEqual([1])
    expect(dueQueue({ db, now: NOW }).map((c) => c.id)).toEqual([1])
  })

  it("the hypercorrection signal is the seat's own last review", () => {
    const { db } = createTestDb()
    seedSeats(db, 2)
    seedCard(db, 1, NOW.toISOString())
    const base = {
      cardId: 1,
      state: 2,
      elapsedDays: 1,
      scheduledDays: 2,
      timeMs: 1000,
      confidence: 1 as const,
    }
    // seat-a was confident and wrong, then seat-b reviewed it well afterwards.
    db.insert(schema.revlog)
      .values([
        { ...base, id: 1000, rating: 1, actorId: 'seat-a', reviewedAt: '2026-11-02T12:00:00.000Z' },
        { ...base, id: 2000, rating: 3, actorId: 'seat-b', reviewedAt: '2026-11-03T12:00:00.000Z' },
      ] as never)
      .run()

    expect(latestActiveRevlogByCard([1], { db, actorId: 'seat-a' }).get(1)?.rating).toBe(1)
    expect(latestActiveRevlogByCard([1], { db }).get(1)?.rating).toBe(3)
  })

  it("a member's undo restores the member's row and leaves the card alone", async () => {
    const { db } = createTestDb()
    seedSeats(db, 2)
    seedCard(db, 1, NOW.toISOString())

    await executeReview({ cardId: 1, grade: 3, confidence: 1, actorId: 'seat-a' }, { db, now: NOW })
    const graded = db.select().from(schema.cardLearnerState).get()
    expect(graded?.reps).toBe(1)
    const cardBefore = db.select().from(schema.cards).get()

    undoCardReview(
      {
        cardId: 1,
        // The seat's own state before it graded: a fresh row on a multi-seat install.
        preReview: {
          id: 1,
          due: NOW.toISOString(),
          stability: 0,
          difficulty: 0,
          elapsedDays: 0,
          scheduledDays: 0,
          reps: 0,
          lapses: 0,
          state: 0,
          lastReview: null,
          learningStep: 0,
        },
        seat: { kind: 'actor', actorId: 'seat-a' },
      },
      { db },
    )

    // The restore landed in the seat's row, and the install's card columns did not move: a member's
    // undo used to write `cards`, which would have moved the owner's queue back to the member's
    // pre-review state.
    expect(db.select().from(schema.cardLearnerState).get()?.reps).toBe(0)
    const cardAfter = db.select().from(schema.cards).get()
    expect(cardAfter?.reps).toBe(cardBefore?.reps)
    expect(cardAfter?.due).toBe(cardBefore?.due)
  })

  it("an attempt image is the seat's own, so one seat's handwriting never answers another's read", () => {
    const { db } = createTestDb()
    seedSeats(db, 2)
    seedCard(db, 1, NOW.toISOString())

    logCardAttemptImage({ cardId: 1, imageData: 'data:image/png;base64,OWNER' }, db)
    logCardAttemptImage({ cardId: 1, imageData: 'data:image/png;base64,MEMBER', actorId: 'seat-a' }, db)

    // The install's own view is the card's newest row, which is what it always was.
    expect(getLatestCardAttemptImage(1, { database: db })?.imageData).toContain('MEMBER')
    // A seat reads only its own: seat-a drew last, and seat-b drew nothing.
    expect(getLatestCardAttemptImage(1, { actorId: 'seat-a', database: db })?.imageData).toContain(
      'MEMBER',
    )
    expect(getLatestCardAttemptImage(1, { actorId: 'seat-b', database: db })).toBeNull()
    // Null means the rows written before anyone was attributable - the install's own.
    expect(getLatestCardAttemptImage(1, { actorId: null, database: db })?.imageData).toContain('OWNER')
  })

  it("a seat's bury is its own row's, so it hides the card from that seat only", () => {
    const { db } = createTestDb()
    seedSeats(db, 2)
    seedCard(db, 1, NOW.toISOString())

    writeSeatBury(db, {
      cardId: 1,
      seat: 'seat-a',
      buryUntil: new Date(NOW.getTime() + 2 * DAY).toISOString(),
      now: NOW,
    })

    expect(db.select().from(schema.cards).get()?.buryUntil).toBeNull()
    expect(db.select().from(schema.cardLearnerState).get()?.buryUntil).not.toBeNull()
    expect(dueQueue({ db, now: NOW, seat: 'seat-a' })).toHaveLength(0)
    expect(dueQueue({ db, now: NOW }).map((c) => c.id)).toEqual([1])
  })
})
