import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'
import { backupAll } from '../src/backup'
import {
  listMergeReports,
  mergeBackupLogged,
  MERGE_REPORT_KEEP,
  recordMergeReport,
} from '../src/sync-report'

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
        'error',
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
    sqlite.close()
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
