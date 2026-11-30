import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'
import { backupAll, inspectBackup, restoreAll } from '../src/backup'
import { computeBackupChecksum, tableDigest, verifyBackupChecksum } from '../src/backup-checksum'
import { mergeBackup } from '../src/sync'

function createDb() {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  return { sqlite, raw }
}

describe('backup checksum (HIS-055)', () => {
  it('digests ignore key order and survive a JSON round trip', () => {
    const a = tableDigest([{ id: 'a', n: 1, x: null }])
    expect(tableDigest([{ x: null, n: 1, id: 'a' }])).toBe(a)
    expect(tableDigest(JSON.parse(JSON.stringify([{ id: 'a', n: 1, x: null }])))).toBe(a)
    expect(tableDigest([{ id: 'a', n: 2, x: null }])).not.toBe(a)
    expect(tableDigest([])).toMatch(/^[0-9a-f]{64}$/)
  })

  it('backupAll stamps a checksum that verifies after JSON serialisation', () => {
    const { raw, sqlite } = createDb()
    const file = JSON.parse(JSON.stringify(backupAll(raw))) as ReturnType<typeof backupAll>
    expect(file.checksum?.algorithm).toBe('sha256')
    expect(verifyBackupChecksum(file.tables, file.checksum)).toMatchObject({
      status: 'verified',
      mismatched: [],
    })
    sqlite.close()
  })

  it('reports absent for a file with no checksum and ignores tables removed after export', () => {
    const rows = { a: [{ id: '1' }], b: [{ id: '2' }] }
    expect(verifyBackupChecksum(rows, undefined).status).toBe('absent')
    const sum = computeBackupChecksum(rows)
    expect(verifyBackupChecksum({ a: rows.a }, sum)).toMatchObject({
      status: 'verified',
      checked: 1,
    })
  })

  it('names the edited table and nothing else', () => {
    const rows = { a: [{ id: '1' }], b: [{ id: '2' }] }
    const sum = computeBackupChecksum(rows)
    const v = verifyBackupChecksum({ a: rows.a, b: [{ id: '3' }] }, sum)
    expect(v).toEqual({ status: 'mismatch', checked: 2, mismatched: ['b'] })
  })

  it('restoreAll and mergeBackup refuse a damaged file and change nothing', async () => {
    const { raw, sqlite } = createDb()
    raw
      .prepare(`INSERT INTO "sync_merge_reports" ("id","at","source","ok") VALUES ('keep',1,'x',1)`)
      .run()
    const file = JSON.parse(JSON.stringify(backupAll(raw))) as ReturnType<typeof backupAll>
    file.tables['sync_merge_reports'] = [{ ...file.tables['sync_merge_reports']![0]!, at: 999 }]
    expect(() => restoreAll(file, raw)).toThrow(/integrity check/)
    await expect(mergeBackup(file, raw)).rejects.toThrow(/integrity check/)
    const n = raw.prepare('SELECT count(*) AS n FROM "sync_merge_reports"').get() as { n: number }
    expect(n.n).toBe(1)
    expect(inspectBackup(file, raw).integrity).toMatchObject({
      status: 'mismatch',
      mismatched: ['sync_merge_reports'],
    })
    sqlite.close()
  })

  it('an undamaged file with a checksum still restores and merges', async () => {
    const { raw, sqlite } = createDb()
    const file = JSON.parse(JSON.stringify(backupAll(raw)))
    expect(() => restoreAll(file, raw)).not.toThrow()
    await expect(mergeBackup(file, raw)).resolves.toBeTruthy()
    sqlite.close()
  })
})
