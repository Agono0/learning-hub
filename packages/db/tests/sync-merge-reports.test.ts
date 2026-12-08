import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'
import { backupAll } from '../src/backup'
import {
  listMergeConflicts,
  listMergeReports,
  mergeBackupLogged,
  mergeFailureCode,
  MERGE_CONFLICT_KEEP,
  MERGE_REPORT_KEEP,
  recordMergeConflicts,
  recordMergeReport,
} from '../src/sync-report'
import { ValidationError } from '../src/review-service'

function createDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  return { sqlite, raw }
}

describe('sync merge report log (migration 082)', () => {
  it('logs a successful merge with counts only', async () => {
    const { raw, sqlite } = createDb()
    const snapshot = backupAll(raw)
    const out = await mergeBackupLogged(snapshot, 'restore-merge', raw)
    expect(out.reportId).toBeTruthy()
    const [row] = listMergeReports(10, raw)
    expect(row).toMatchObject({
      id: out.reportId,
      source: 'restore-merge',
      ok: true,
      error: null,
      tablesProcessed: out.tablesProcessed,
      inserted: out.inserted,
    })
    expect(Object.keys(row!).sort()).toEqual(
      [
        'at',
        'details',
        'error',
        'errorCode',
        'id',
        'inserted',
        'ok',
        'rescheduledCards',
        'source',
        'tablesProcessed',
        'tombstoned',
        'updated',
      ].sort(),
    )
    sqlite.close()
  })

  it('logs a refused merge and rethrows the original error', async () => {
    const { raw, sqlite } = createDb()
    await expect(mergeBackupLogged({ nope: true }, 'cloud-pull', raw)).rejects.toThrow(
      /invalid backup file/,
    )
    const [row] = listMergeReports(10, raw)
    expect(row).toMatchObject({ source: 'cloud-pull', ok: false, inserted: 0 })
    expect(row!.error).toMatch(/invalid backup file/)
    expect(row!.errorCode).toBe('payload')
    sqlite.close()
  })

  it('names why a merge was refused, and keeps the message beside the name', () => {
    const { raw, sqlite } = createDb()
    // The message is a diagnostic, so it is kept; the code is what a sentence is built from.
    const payload = recordMergeReport(
      {
        source: 'cloud-sync',
        error: 'backup contains unknown table(s): nope',
        errorCode: 'payload',
      },
      raw,
    )
    expect(payload.errorCode).toBe('payload')
    expect(payload.error).toContain('unknown table')

    const storage = recordMergeReport(
      { source: 'cloud-sync', error: 'database or disk is full', errorCode: 'storage' },
      raw,
    )
    expect(storage.errorCode).toBe('storage')

    // A caller that says nothing gets `unknown`, never a guess.
    const silent = recordMergeReport({ source: 'cloud-sync', error: 'x' }, raw)
    expect(silent.errorCode).toBe('unknown')
    sqlite.close()
  })

  it('classifies a refusal from the error it caught', () => {
    expect(mergeFailureCode(new ValidationError('invalid backup file'))).toBe('payload')
    expect(mergeFailureCode(Object.assign(new Error('disk'), { code: 'SQLITE_FULL' }))).toBe(
      'storage',
    )
    expect(mergeFailureCode(new Error('something else'))).toBe('unknown')
    expect(mergeFailureCode('not an error')).toBe('unknown')
  })

  it('prunes to the newest MERGE_REPORT_KEEP rows and orders newest first', () => {
    const { raw, sqlite } = createDb()
    for (let i = 0; i < MERGE_REPORT_KEEP + 5; i++) {
      recordMergeReport({ source: 'cloud-sync', error: 'x', at: 1000 + i }, raw)
    }
    const all = listMergeReports(10_000, raw)
    expect(all).toHaveLength(MERGE_REPORT_KEEP)
    expect(all[0]!.at).toBe(1000 + MERGE_REPORT_KEEP + 4)
    expect(all.at(-1)!.at).toBe(1005)
    expect(listMergeReports(3, raw)).toHaveLength(3)
    sqlite.close()
  })

  it('truncates long failure messages', () => {
    const { raw, sqlite } = createDb()
    const r = recordMergeReport({ source: 'restore-merge', error: 'e'.repeat(5000) }, raw)
    expect(r.error).toHaveLength(300)
    sqlite.close()
  })

  it('is device-local: a foreign report row in a snapshot is never merged in', async () => {
    const { raw, sqlite } = createDb()
    const snapshot = backupAll(raw)
    delete snapshot.checksum // hand-crafted foreign file
    snapshot.tables['sync_merge_reports'] = [
      {
        id: 'foreign-1',
        at: 5,
        source: 'cloud-sync',
        ok: 1,
        tables_processed: 1,
        inserted: 99,
        updated: 0,
        tombstoned: 0,
        rescheduled_cards: 0,
        error: null,
      },
    ]
    await mergeBackupLogged(snapshot, 'cloud-pull', raw)
    const ids = listMergeReports(10, raw).map((r) => r.id)
    expect(ids).not.toContain('foreign-1')
    expect(ids).toHaveLength(1)
    sqlite.close()
  })
})

describe('merge conflict log (migration 083)', () => {
  function seedSettings(raw: RawSqliteHandle, theme: string, updatedAt: string) {
    raw.prepare(`DELETE FROM "user_settings"`).run()
    raw
      .prepare(
        `INSERT INTO "user_settings" ("id","session_minutes","updated_at") VALUES ('default',?,?)`,
      )
      .run(theme === 'a' ? 11 : 37, updatedAt)
  }

  it('records who won and which columns differed, without values', async () => {
    const a = createDb()
    const b = createDb()
    seedSettings(a.raw, 'a', '2026-01-01T00:00:00.000Z')
    seedSettings(b.raw, 'b', '2026-02-01T00:00:00.000Z')
    const olderSnapshot = backupAll(a.raw)
    // b is newer: merging b into a, the incoming side wins.
    await mergeBackupLogged(backupAll(b.raw), 'cloud-pull', a.raw)
    const [c] = listMergeConflicts(10, a.raw)
    expect(c).toMatchObject({
      table: 'user_settings',
      winner: 'incoming',
      incomingAt: '2026-02-01T00:00:00.000Z',
      localAt: '2026-01-01T00:00:00.000Z',
    })
    expect(c!.columns).toContain('session_minutes')
    expect(Object.values({ ...c, id: '', reportId: '' }).join('|')).not.toMatch(/\b37\b/)
    // Merging the older a into b: the local side wins.
    await mergeBackupLogged(olderSnapshot, 'cloud-pull', b.raw)
    expect(listMergeConflicts(10, b.raw)[0]).toMatchObject({ winner: 'local' })
    a.sqlite.close()
    b.sqlite.close()
  })

  it('logs the report and its conflict rows when no callback is passed', async () => {
    const a = createDb()
    const b = createDb()
    seedSettings(a.raw, 'a', '2026-01-01T00:00:00.000Z')
    seedSettings(b.raw, 'b', '2026-02-01T00:00:00.000Z')
    const out = await mergeBackupLogged(backupAll(b.raw), 'local-session', a.raw)
    expect(out.reportId).toBeTruthy()
    expect(listMergeReports(10, a.raw).map((r) => r.id)).toContain(out.reportId)
    const logged = listMergeConflicts(10, a.raw)
    expect(logged.length).toBeGreaterThan(0)
    expect(logged.some((c) => c.table === 'user_settings')).toBe(true)
    a.sqlite.close()
    b.sqlite.close()
  })

  it('hands the same conflicts to the callback and still writes them to the log', async () => {
    const a = createDb()
    const b = createDb()
    seedSettings(a.raw, 'a', '2026-01-01T00:00:00.000Z')
    seedSettings(b.raw, 'b', '2026-02-01T00:00:00.000Z')
    const seen: { table: string; winner: string }[] = []
    const out = await mergeBackupLogged(backupAll(b.raw), 'local-session', a.raw, (c) =>
      seen.push({ table: c.table, winner: c.winner }),
    )
    expect(seen.length).toBeGreaterThan(0)
    expect(seen.find((c) => c.table === 'user_settings')).toMatchObject({ winner: 'incoming' })
    expect(out.reportId).toBeTruthy()
    const logged = listMergeConflicts(10, a.raw)
    expect(logged.length).toBe(seen.length)
    expect(logged.some((c) => c.table === 'user_settings' && c.winner === 'incoming')).toBe(true)
    a.sqlite.close()
    b.sqlite.close()
  })

  it('logs nothing when both devices already agree', async () => {
    const a = createDb()
    seedSettings(a.raw, 'a', '2026-01-01T00:00:00.000Z')
    await mergeBackupLogged(backupAll(a.raw), 'restore-merge', a.raw)
    expect(listMergeConflicts(10, a.raw)).toHaveLength(0)
    a.sqlite.close()
  })

  it('prunes to the newest MERGE_CONFLICT_KEEP rows', () => {
    const a = createDb()
    const rows = Array.from({ length: MERGE_CONFLICT_KEEP + 3 }, (_, i) => ({
      table: 't',
      winner: 'local' as const,
      columns: ['x'],
      incomingAt: String(i),
      localAt: '0',
    }))
    recordMergeConflicts(rows.slice(0, 400), null, a.raw, 1)
    recordMergeConflicts(rows.slice(0, 400), 'r', a.raw, 2)
    const all = listMergeConflicts(10_000, a.raw)
    expect(all).toHaveLength(MERGE_CONFLICT_KEEP)
    expect(all[0]!.at).toBe(2)
    a.sqlite.close()
  })
})
