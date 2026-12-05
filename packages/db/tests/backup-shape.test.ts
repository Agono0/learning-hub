/**
 * Backup document shape (spec 27 ENC-050) on a real schema in memory: the version is checked before
 * any write, unknown tables are refused, every present table is an array even when empty, and the
 * document carries no identifier.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type RawSqliteHandle } from '../src/index'
import { BACKUP_VERSION, backupAll, restoreAll } from '../src/backup'
import { findIdentifiers } from '../src/backup-file'
import { ValidationError } from '../src/review-service'

let handle: RawSqliteHandle
beforeAll(async () => {
  handle = (await initDb({ path: ':memory:' })).$client
})

describe('backup document shape', () => {
  it('is version 1 and writes every present table as an array, empty ones included', () => {
    const doc = backupAll(handle)
    expect(doc.version).toBe(BACKUP_VERSION)
    expect(BACKUP_VERSION).toBe(1)
    const names = Object.keys(doc.tables)
    expect(names.length).toBeGreaterThan(50)
    for (const name of names) expect(Array.isArray(doc.tables[name])).toBe(true)
    expect(names.some((n) => doc.tables[n]!.length === 0)).toBe(true)
  })

  it('carries no device id, account id or host name', () => {
    const doc = backupAll(handle) as unknown as Record<string, unknown>
    expect(findIdentifiers(doc)).toEqual([])
  })

  it('refuses a newer or zero version and leaves the database alone', () => {
    const before = JSON.stringify(backupAll(handle).tables)
    const base = backupAll(handle)
    expect(() => restoreAll({ ...base, version: BACKUP_VERSION + 1 }, handle)).toThrow(
      ValidationError,
    )
    expect(() => restoreAll({ ...base, version: 0 }, handle)).toThrow(/unsupported backup version/)
    expect(JSON.stringify(backupAll(handle).tables)).toBe(before)
  })

  it('refuses a table that is not known, so a crafted file cannot create one', () => {
    const base = backupAll(handle)
    const crafted = {
      ...base,
      checksum: undefined,
      tables: { ...base.tables, evil_table: [{ id: 1 }] },
    }
    expect(() => restoreAll(crafted, handle)).toThrow(/unknown table/)
  })
})
