/**
 * Migration 530: document reading positions get their own table.
 *
 * `reading_positions` is source-shaped (migration 155, written by `readingOffsets`). Migration 388
 * assumed a different shape and the position repo selected an `id` column that was never there, so
 * saving or loading a position failed on every install. These tests run against a database that
 * already holds rows in `reading_positions`, which is the half an empty-database test skips.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { readingDocPositionsMigration } from '../src/migrations/530-reading-doc-positions'
import { getRawDb, initDb, readingStateRepo, setDb } from '../src/index'

const now = new Date('2026-12-01T09:00:00Z')

async function freshDb() {
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'rdp-')), 'db.sqlite') })
  setDb(db)
  return getRawDb()
}

describe('reading_doc_positions', () => {
  it('saves and reloads a position on an install built from the real migrations', async () => {
    await freshDb()
    expect(readingStateRepo.getPosition(1, 'u1')).toBeNull()
    readingStateRepo.savePosition(
      { documentId: 1, actorId: 'u1', page: 12, fraction: 0.4, pageCount: 100 },
      { now },
    )
    expect(readingStateRepo.getPosition(1, 'u1')).toMatchObject({ page: 12, pageCount: 100 })
  })

  it('leaves the source-shaped rows the reading-book repo wrote untouched, and copies document rows', async () => {
    const raw = await freshDb()
    const columns = (
      raw.prepare(`PRAGMA table_info("reading_positions")`).all() as { name: string }[]
    ).map((c) => c.name)
    expect(columns).toContain('source_id')
    expect(columns).not.toContain('id')

    raw.exec('PRAGMA foreign_keys = OFF')
    const stamp = '2026-12-01T08:00:00Z'
    // A source-shaped row, exactly what readingOffsets writes: no document or actor.
    raw
      .prepare(
        'INSERT INTO reading_positions (source_id, ordinal, char_offset, percent, updated_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(41, 3, 1200, 0.5, stamp)
    // A document-shaped row an earlier install left in the same table (columns 388 added).
    raw
      .prepare(
        'INSERT INTO reading_positions (source_id, ordinal, char_offset, percent, updated_at, document_id, actor_id, page, fraction, page_count, mode) VALUES (?, 0, 0, 0, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(42, stamp, 7, 'u-old', 9, 0.25, 50, 'paged')

    const before = (
      raw.prepare('SELECT count(*) AS n FROM reading_positions').get() as { n: number }
    ).n
    readingDocPositionsMigration.up(createMigrationContext(raw))
    readingDocPositionsMigration.up(createMigrationContext(raw)) // idempotent

    expect(
      (raw.prepare('SELECT count(*) AS n FROM reading_positions').get() as { n: number }).n,
    ).toBe(before)
    expect(
      raw.prepare('SELECT ordinal, char_offset FROM reading_positions WHERE source_id = 41').get(),
    ).toEqual({ ordinal: 3, char_offset: 1200 })
    // Only the document-shaped row is carried over, once.
    const copied = raw
      .prepare(
        'SELECT document_id, actor_id, page, fraction, page_count, mode FROM reading_doc_positions',
      )
      .all()
    expect(copied).toEqual([
      { document_id: 7, actor_id: 'u-old', page: 9, fraction: 0.25, page_count: 50, mode: 'paged' },
    ])
    // And the repo reads it through its own select.
    expect(readingStateRepo.getPosition(7, 'u-old')).toMatchObject({ page: 9, mode: 'paged' })
  })
})
