/**
 * A deck's change log, stored (spec 10.52 CHS-001..003): lines are written in plain words, read
 * newest first through an opaque cursor, pruned on the stated schedule, and taken with the deck.
 */
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { describe, expect, it } from 'vitest'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import {
  allDeckChanges,
  countDeckChanges,
  deleteDeckChanges,
  listDeckChanges,
  pruneDeckChanges,
  recordDeckChange,
} from '../src/repos'

function freshDb(): { db: LearningHubDB; raw: RawSqliteHandle } {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return { db, raw }
}

function makeDeck(db: LearningHubDB, name: string): number {
  const [row] = db.insert(schema.decks).values({ name }).returning().all()
  return row!.id
}

describe('a deck writes its own history', () => {
  it('renders a plain-words line per kind, with the count', () => {
    const { db } = freshDb()
    const deckId = makeDeck(db, 'Biology')
    recordDeckChange({ deckId, kind: 'import', facts: { count: 182, source: 'biology.apkg' } }, db)
    recordDeckChange({ deckId, kind: 'move-out', facts: { count: 31, target: 'Chemistry' } }, db)
    recordDeckChange({ deckId, kind: 'rename', facts: { from: 'Bio', to: 'Biology' } }, db)

    const lines = allDeckChanges(deckId, db)
    expect(lines.map((l) => l.summary)).toEqual([
      'Renamed from Bio to Biology',
      '31 cards moved to Chemistry',
      '182 cards imported from biology.apkg',
    ])
    expect(lines[2]?.count).toBe(182)
  })

  it('refuses a study event: the log is about the deck, not the learner', () => {
    const { db } = freshDb()
    const deckId = makeDeck(db, 'Chemistry')
    expect(() =>
      recordDeckChange({ deckId, kind: 'review' as never, facts: { count: 1 } }, db),
    ).toThrow(/never records review/)
    expect(countDeckChanges(deckId, db)).toBe(0)
  })

  it('pages newest first, and a tampered cursor is refused', () => {
    const { db } = freshDb()
    const deckId = makeDeck(db, 'History')
    for (let i = 0; i < 5; i++) {
      recordDeckChange(
        { deckId, kind: 'bulk-edit', facts: { count: i + 1 }, at: `2026-01-0${i + 1}T00:00:00Z` },
        db,
      )
    }
    const first = listDeckChanges({ deckId, limit: 2 }, db)
    if ('error' in first) throw new Error('unexpected bad cursor')
    expect(first.items.map((l) => l.count)).toEqual([5, 4])
    expect(first.next).toBeTruthy()

    const second = listDeckChanges({ deckId, limit: 2, cursor: first.next! }, db)
    if ('error' in second) throw new Error('unexpected bad cursor')
    expect(second.items.map((l) => l.count)).toEqual([3, 2])

    const third = listDeckChanges({ deckId, limit: 2, cursor: second.next! }, db)
    if ('error' in third) throw new Error('unexpected bad cursor')
    expect(third.items.map((l) => l.count)).toEqual([1])
    expect(third.next).toBeNull()

    expect(listDeckChanges({ deckId, cursor: 'not-a-cursor' }, db)).toEqual({
      error: 'bad_cursor',
    })
  })

  it('prunes on the stated schedule and keeps what is inside it', () => {
    const { db } = freshDb()
    const deckId = makeDeck(db, 'Old')
    recordDeckChange({ deckId, kind: 'reset', facts: { count: 3 }, at: '2024-01-01T00:00:00Z' }, db)
    recordDeckChange({ deckId, kind: 'reset', facts: { count: 4 }, at: '2025-12-20T00:00:00Z' }, db)
    const removed = pruneDeckChanges({ deckId, keepDays: 30, now: '2026-01-01T00:00:00Z' }, db)
    expect(removed).toBe(1)
    expect(countDeckChanges(deckId, db)).toBe(1)
    expect(allDeckChanges(deckId, db)[0]?.createdAt).toBe('2025-12-20T00:00:00Z')
  })

  it('deletes with its deck', () => {
    const { db } = freshDb()
    const deckId = makeDeck(db, 'Doomed')
    recordDeckChange({ deckId, kind: 'copy', facts: { count: 2, source: 'Spanish' } }, db)
    expect(deleteDeckChanges(deckId, db)).toBe(1)
    expect(allDeckChanges(deckId, db)).toEqual([])
  })

  it('keeps one deck out of another deck’s log', () => {
    const { db } = freshDb()
    const a = makeDeck(db, 'A')
    const b = makeDeck(db, 'B')
    recordDeckChange({ deckId: a, kind: 'reset', facts: { count: 1 } }, db)
    expect(allDeckChanges(b, db)).toEqual([])
    expect(countDeckChanges(a, db)).toBe(1)
  })
})
