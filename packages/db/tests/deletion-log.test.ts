/**
 * The deletion log (migration 218; HIS-073): every delete is recorded with type, title and
 * time, permanent deletes are marked, rows rotate out after 30 days, the log is searchable,
 * and the CSV export carries titles and times only with a UTF-8 byte order mark.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaTables } from '../src/schema-ddl'
import { runMigrations } from '../src/migrations'
import { deletionLogMigration } from '../src/migrations/218-deletion-log'
import type { RawSqliteHandle } from '../src/index'
import { deletionsToCsv, listDeletions, logDeletion } from '../src/deletion-log'

const T0 = Date.parse('2026-11-15T12:00:00.000Z')
const DAY = 24 * 60 * 60 * 1000

function createDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  return { sqlite, raw }
}

describe('logDeletion and listDeletions', () => {
  it('round-trips a restorable and a permanent delete, newest first', () => {
    const { raw } = createDb()
    logDeletion(
      { itemType: 'page', itemId: 'p1', title: 'Reading notes', trashEntryId: 'p1', at: T0 },
      { raw },
    )
    logDeletion(
      { itemType: 'deck', itemId: '42', title: 'Old deck', permanent: true, at: T0 + 1000 },
      { raw },
    )
    const rows = listDeletions({ now: T0 + 2000, raw })
    expect(rows).toHaveLength(2)
    expect(rows[0]!.itemType).toBe('deck')
    expect(rows[0]!.permanent).toBe(true)
    expect(rows[0]!.trashEntryId).toBeNull()
    expect(rows[1]!.itemType).toBe('page')
    expect(rows[1]!.permanent).toBe(false)
    expect(rows[1]!.trashEntryId).toBe('p1')
    expect(rows[1]!.title).toBe('Reading notes')
    expect(rows[1]!.deletedAt).toBe(T0)
  })

  it('rotates rows older than the 30 day window on write and on read', () => {
    const { raw } = createDb()
    logDeletion({ itemType: 'note', itemId: '1', title: 'Ancient', at: T0 - 31 * DAY }, { raw })
    logDeletion({ itemType: 'note', itemId: '2', title: 'Recent', at: T0 - 29 * DAY }, { raw })
    const rows = listDeletions({ now: T0, raw })
    expect(rows.map((r) => r.title)).toEqual(['Recent'])
  })

  it('searches titles without LIKE wildcards leaking from the query', () => {
    const { raw } = createDb()
    logDeletion({ itemType: 'page', itemId: 'p1', title: '100% done', at: T0 }, { raw })
    logDeletion({ itemType: 'page', itemId: 'p2', title: '1000 steps', at: T0 }, { raw })
    const all = listDeletions({ q: '100', now: T0, raw })
    expect(all).toHaveLength(2)
    const literal = listDeletions({ q: '100%', now: T0, raw })
    expect(literal.map((r) => r.title)).toEqual(['100% done'])
  })

  it('truncates long titles and never stores content', () => {
    const { raw } = createDb()
    logDeletion({ itemType: 'note', itemId: '1', title: 'x'.repeat(500), at: T0 }, { raw })
    const [row] = listDeletions({ now: T0, raw })
    expect(row!.title.length).toBeLessThanOrEqual(200)
    expect(Object.keys(row!).sort()).toEqual(
      ['deletedAt', 'id', 'itemId', 'itemType', 'permanent', 'title', 'trashEntryId'].sort(),
    )
  })

  it('never fails the delete when the table is missing', () => {
    const sqlite = new Database(':memory:')
    const raw = sqlite as unknown as RawSqliteHandle
    expect(() =>
      logDeletion({ itemType: 'page', itemId: 'p1', title: 'x', at: T0 }, { raw }),
    ).not.toThrow()
  })
})

describe('deletionsToCsv', () => {
  it('starts with a byte order mark and carries titles and times only', () => {
    const { raw } = createDb()
    logDeletion(
      { itemType: 'page', itemId: 'p1', title: 'ملاحظات "القراءة", الجزء 1', at: T0 },
      { raw },
    )
    const csv = deletionsToCsv(listDeletions({ now: T0, raw }))
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    const lines = csv.slice(1).trim().split('\r\n')
    expect(lines[0]).toBe('type,title,deleted_at,restorable')
    expect(lines).toHaveLength(2)
    expect(lines[1]).toContain('"ملاحظات ""القراءة"", الجزء 1"')
    expect(lines[1]).toContain(new Date(T0).toISOString())
    expect(lines[1]).toContain('yes')
    expect(csv).not.toContain('p1')
    expect(csv).not.toContain('content')
  })
})

describe('migration 218', () => {
  it('creates the table on a database that never had it', () => {
    const sqlite = new Database(':memory:')
    const raw = sqlite as unknown as RawSqliteHandle
    expect(() => raw.prepare('SELECT 1 FROM deletion_log LIMIT 1').all()).toThrow()
    runMigrations(raw, [deletionLogMigration])
    logDeletion({ itemType: 'deck', itemId: '7', title: 'Migrated', at: T0 }, { raw })
    const rows = listDeletions({ now: T0, raw })
    expect(rows.map((r) => r.title)).toEqual(['Migrated'])
    // Idempotent on a second run.
    runMigrations(raw, [deletionLogMigration])
    expect(listDeletions({ now: T0, raw })).toHaveLength(1)
  })
})
