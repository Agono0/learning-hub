/**
 * Guard: the date watcher fire ledger is server-local. It has a composite key and no id
 * column, so a sync merge cannot key on it, and a foreign snapshot must never plant fires
 * (which would silence a reminder) or remove local ones (which would repeat it).
 */
import { beforeAll, describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { initDb, type RawSqliteHandle } from '../src/index'
import { ensureSchemaIndexes } from '../src/schema-ddl'
import { mergeBackup } from '../src/sync'
import { backupAll } from '../src/backup'

let ddlSource: RawSqliteHandle
beforeAll(async () => {
  ddlSource = (await initDb({ path: ':memory:' })).$client
})

function createTestDb(): Database.Database {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const ddls = ddlSource
    .prepare(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'fts_%' AND sql IS NOT NULL",
    )
    .all() as { sql: string }[]
  for (const { sql } of ddls) sqlite.exec(sql)
  return sqlite
}
const fires = (db: Database.Database) =>
  db.prepare('SELECT rule_id, response_id, day FROM automation_date_fires ORDER BY 1, 2').all()

describe('automation_date_fires stays on this device', () => {
  it('ignores foreign fires in a sync snapshot and keeps local ones', async () => {
    // A snapshot genuinely exported by another device that holds a fire of its own.
    const other = createTestDb()
    other
      .prepare(
        "INSERT INTO automation_date_fires (rule_id, response_id, day, fired_at) VALUES ('r', 'planted', '2030-01-01', 1)",
      )
      .run()
    const snapshot = backupAll(other)
    const db = createTestDb()
    ensureSchemaIndexes(db as unknown as RawSqliteHandle)
    db.prepare(
      "INSERT INTO automation_date_fires (rule_id, response_id, day, fired_at) VALUES ('r', 'local', '2030-02-02', 2)",
    ).run()
    await mergeBackup(snapshot, db as unknown as RawSqliteHandle)
    expect(fires(db)).toEqual([{ rule_id: 'r', response_id: 'local', day: '2030-02-02' }])
  })

  it('merging an empty snapshot does not clear the ledger', async () => {
    const db = createTestDb()
    ensureSchemaIndexes(db as unknown as RawSqliteHandle)
    db.prepare(
      "INSERT INTO automation_date_fires (rule_id, response_id, day, fired_at) VALUES ('r', 'a', '2030-02-02', 2)",
    ).run()
    await mergeBackup(backupAll(createTestDb()), db as unknown as RawSqliteHandle)
    expect(fires(db)).toHaveLength(1)
  })
})
