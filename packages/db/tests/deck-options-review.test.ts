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

describe('deck options in the review service (spec 10, MXI-001)', () => {
  const now = new Date('2026-11-30T12:00:00.000Z')
  const matureCard = {
    id: 1,
    deckId: 1,
    type: 'basic' as const,
    content: { basic: { front: 'q', back: 'a' } },
    due: now.toISOString(),
    state: 2,
    stability: 400,
    difficulty: 5,
    scheduledDays: 300,
    reps: 12,
    lapses: 0,
    lastReview: new Date(now.getTime() - 300 * 86_400_000).toISOString(),
    createdAt: now.toISOString(),
  }

  it('lands a long interval at the deck cap and keeps stability as computed', async () => {
    const free = createTestDb().db
    free.insert(schema.cards).values(matureCard).run()
    const base = await executeReview({ cardId: 1, grade: 3, today: now }, { db: free, now })
    expect(base.card.scheduledDays).toBeGreaterThan(30)

    const capped = createTestDb().db
    capped.update(schema.decks).set({ maxIntervalDays: 30 }).where(eq(schema.decks.id, 1)).run()
    capped.insert(schema.cards).values(matureCard).run()
    const r = await executeReview({ cardId: 1, grade: 3, today: now }, { db: capped, now })
    expect(r.card.scheduledDays).toBe(30)
    expect(r.card.due).toBe(new Date(now.getTime() + 30 * 86_400_000).toISOString())
    // The memory estimate is the scheduler's, not the cap's.
    expect(r.card.stability).toBe(base.card.stability)
    expect(r.card.difficulty).toBe(base.card.difficulty)
  })

  it('leaves the interval alone when no cap is set', async () => {
    const db = createTestDb().db
    db.insert(schema.cards).values(matureCard).run()
    const r = await executeReview({ cardId: 1, grade: 3, today: now }, { db, now })
    expect(r.card.scheduledDays).toBeGreaterThan(100)
  })
})
