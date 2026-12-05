import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { inspectBackup } from '../src/backup'

let db: Database.Database
beforeEach(() => {
  db = new Database(':memory:')
  db.exec(`CREATE TABLE decks (id INTEGER PRIMARY KEY, name TEXT);
    CREATE TABLE cards (id INTEGER PRIMARY KEY, content TEXT);
    CREATE TABLE sync_configs (id TEXT PRIMARY KEY, token TEXT);
    INSERT INTO decks VALUES (1, 'private local name');
    INSERT INTO cards VALUES (1, 'private card');
    INSERT INTO sync_configs VALUES ('local', 'never return me');`)
})
afterEach(() => db.close())
const file = (tables: Record<string, unknown> = {}) => ({
  version: 1,
  exportedAt: '2026-11-29',
  tables,
})
const snapshot = () =>
  ['decks', 'cards', 'sync_configs'].map((table) => db.prepare(`SELECT * FROM ${table}`).all())

describe('read-only backup inspection', () => {
  it('compares counts and warns about omitted non-device-local tables', () => {
    const before = snapshot()
    const result = inspectBackup(file({ decks: [{ id: 2 }, { id: 3 }] }), db)
    expect(result.incomingRows).toBe(2)
    expect(result.omittedLocalTables).toEqual(['cards'])
    expect(result.tables.find((t) => t.name === 'decks')).toMatchObject({
      localRows: 1,
      incomingRows: 2,
      included: true,
    })
    expect(result.tables.find((t) => t.name === 'sync_configs')).toMatchObject({
      protected: true,
      localRows: 1,
    })
    expect(snapshot()).toEqual(before)
  })
  it('distinguishes included empty tables from missing tables', () => {
    const result = inspectBackup(file({ decks: [], cards: [], sync_configs: [] }), db)
    expect(result.omittedLocalTables).toEqual([])
    expect(result.incomingRows).toBe(0)
    expect(inspectBackup(file(), db).omittedLocalTables).toEqual(['cards', 'decks'])
  })
  it('returns no local or incoming row values, including protected rows', () => {
    const result = inspectBackup(
      file({
        sync_configs: [{ token: 'incoming-secret' }],
        decks: [{ name: 'incoming private content' }],
      }),
      db,
    )
    const text = JSON.stringify(result)
    for (const value of [
      'incoming-secret',
      'incoming private content',
      'never return me',
      'private local name',
      'private card',
    ])
      expect(text).not.toContain(value)
    expect(result.tables.find((t) => t.name === 'sync_configs')?.incomingRows).toBe(1)
  })
  it('reports known tables missing in this installation without claiming restore success', () => {
    expect(inspectBackup(file({ notes: [{ id: 1 }] }), db).unavailableTables).toEqual(['notes'])
    expect(inspectBackup(file({ notes: [] }), db).unavailableTables).toEqual([])
  })
  it.each([
    null,
    { version: 2, exportedAt: '', tables: {} },
    { version: 0, exportedAt: '', tables: {} },
    file({ attacker_table: [] }),
    file({ decks: [null] }),
    file({ decks: [{ nested: {} }] }),
  ])('rejects malformed or incompatible data without writes: %j', (input) => {
    const before = snapshot()
    expect(() => inspectBackup(input, db)).toThrow()
    expect(snapshot()).toEqual(before)
  })
  it('never echoes arbitrary unknown names or row values in errors', () => {
    expect(() => inspectBackup(file({ secret_name: [] }), db)).toThrow(
      'Backup contains unknown tables',
    )
    expect(() => inspectBackup(file({ decks: [{ secret_field: {} }] }), db)).toThrow(
      'Invalid backup envelope or unsupported backup version',
    )
  })
})
