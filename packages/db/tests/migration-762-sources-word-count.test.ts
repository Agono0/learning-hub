/**
 * Migration 762: `sources.word_count` (#5806).
 *
 * The stored length of a reading source is what lets the shelf stop selecting every document body.
 * That count is only trustworthy if the migration that adds it fills it, so these are the cases for
 * the migration itself: it is registered once and in id order, a fresh database has the column, an
 * install that already holds rows gets every count filled exactly once, and the check it declares
 * reads back what it wrote.
 *
 * The install that already holds rows is the half a fresh-database case cannot reach: `addColumn`
 * returns without touching a database that already has the column, so a backfill bug only shows on
 * a table that predates it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { countWords } from '@learning-hub/core/word-count'
import { MIGRATIONS, assertMigrationOrder, createMigrationContext } from '../src/migrations'
import { sourcesWordCountMigration } from '../src/migrations/762-sources-word-count'
import { getRawDb, initDb } from '../src/index'

const BODY = 'The river carried the light downstream and the reader followed it to the end. '

/** `sources` as it was before 762: every column but `word_count`. */
const OLD_SOURCES = `CREATE TABLE "sources" (
  "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  "kind" text NOT NULL,
  "title" text NOT NULL,
  "url" text,
  "content" text NOT NULL,
  "priority" real NOT NULL DEFAULT 50,
  "position" integer NOT NULL DEFAULT 0,
  "position_word" integer,
  "status" text NOT NULL DEFAULT 'queued',
  "added_at" text NOT NULL,
  "last_read_at" text
)`

const INSERT_OLD = `INSERT INTO "sources" (id, kind, title, content, added_at)
  VALUES (?, 'text', ?, ?, '2026-12-01T08:00:00.000Z')`

/** A pre-762 install holding three rows: two with text, one empty. */
function oldInstall() {
  const raw = new Database(join(mkdtempSync(join(tmpdir(), 'm762-')), 'old.sqlite'))
  raw.exec(OLD_SOURCES)
  const insert = raw.prepare(INSERT_OLD)
  insert.run(1, 'One', BODY)
  insert.run(2, 'Two', BODY + BODY)
  insert.run(3, 'Empty', '')
  return raw
}

const rows = (raw: Database.Database) =>
  raw.prepare('SELECT id, content, word_count FROM "sources" ORDER BY id').all() as {
    id: number
    content: string
    word_count: number
  }[]

describe('migration 762 sources.word_count', () => {
  it('is registered once, under its own name, in id order', () => {
    const mine = MIGRATIONS.filter((migration) => migration.id === 762)
    expect(mine).toHaveLength(1)
    expect(mine[0]!.name).toBe('sources-word-count')
    expect(mine[0]).toBe(sourcesWordCountMigration)
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })

  it('gives a fresh database the column, not null and defaulting to zero', async () => {
    await initDb({ path: join(mkdtempSync(join(tmpdir(), 'm762-fresh-')), 'fresh.sqlite') })
    const columns = getRawDb().pragma('table_info("sources")') as {
      name: string
      notnull: number
      dflt_value: string | null
    }[]
    const column = columns.find((entry) => entry.name === 'word_count')
    expect(column).toBeDefined()
    expect(column!.notnull).toBe(1)
    expect(String(column!.dflt_value)).toBe('0')
  })

  it('fills every count on an install that already holds rows, once', () => {
    const raw = oldInstall()
    sourcesWordCountMigration.up(createMigrationContext(raw as never))
    const filled = rows(raw)
    expect(filled.map((row) => row.word_count)).toEqual(
      filled.map((row) => countWords(row.content)),
    )
    // The second run is the one that catches a backfill that adds to the stored value instead of
    // writing it: the row it already counted would come out at twice the length.
    sourcesWordCountMigration.up(createMigrationContext(raw as never))
    expect(rows(raw)).toEqual(filled)
  })

  it('verifies the copy it made, and finds nothing to block on', () => {
    const raw = oldInstall()
    const ctx = createMigrationContext(raw as never)
    sourcesWordCountMigration.up(ctx)
    const run = sourcesWordCountMigration.verify!(ctx)
    expect(run.result.migration).toBe('sources-word-count')
    expect(run.result.compared).toBe(3)
    expect(run.result.mismatched).toBe(0)
    expect(run.result.blocksContractStep).toBe(false)
    expect(run.scanned).toBe(3)
    expect(run.complete).toBe(true)
    expect(run.truncated).toBe(false)
    expect(run.batches).toEqual([3])
  })
})
