import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { databasesMigration } from '../src/migrations/047-databases'
import { pagesWorkspacesMigration } from '../src/migrations/044-pages-workspaces'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'
import { computeBackupChecksum } from '../src/backup-checksum'
it('adds five database tables idempotently without changing legacy task bytes', () => {
  const raw = new Database(':memory:')
  raw.exec(
    "CREATE TABLE tasks(id INTEGER PRIMARY KEY, title TEXT); INSERT INTO tasks VALUES(1, 'Original');",
  )
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  pagesWorkspacesMigration.up(ctx)
  databasesMigration.up(ctx)
  databasesMigration.up(ctx)
  expect(raw.prepare('SELECT * FROM tasks').get()).toEqual({ id: 1, title: 'Original' })
  for (const name of ['databases', 'db_properties', 'db_rows', 'db_values', 'db_views'])
    expect(ctx.hasTable(name)).toBe(true)
  expect(
    raw
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'db_%collection_idx'",
      )
      .all(),
  ).toHaveLength(3)
  raw.close()
})
it('keeps databases in local backups but strips actual outgoing cloud payloads', async () => {
  const { mkdtempSync } = await import('node:fs'),
    { tmpdir } = await import('node:os'),
    { join } = await import('node:path')
  const { initDb, getRawDb, backupAll, saveSyncConfig, executeCloudSync } =
    await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const { createStoredDatabase, changeStoredProperty } = await import('../src/repos/databases')
  const { createStoredDatabaseRow } = await import('../src/repos/database-rows')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'dbsync-')), 'db.sqlite') })
  const w = createPageWorkspace('Local', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'Private collection' }, db)
  d = changeStoredProperty(d.id, w.id, { action: 'add', name: 'Private', type: 'text' }, db)
  createStoredDatabaseRow(
    d.id,
    w.id,
    { title: 'Private row', values: { [d.properties[1].id]: 'Private cell' } },
    db,
  )
  const raw = getRawDb(),
    tables = ['databases', 'db_properties', 'db_rows', 'db_values', 'db_views']
  for (const table of tables) expect(backupAll(raw).tables[table].length).toBeGreaterThan(0)
  saveSyncConfig(
    {
      provider: 'webdav',
      config: { url: 'https://sync.invalid/database.json', username: 'test', password: 'test' },
      encryptionEnabled: false,
    },
    raw,
  )
  let outgoing = ''
  await executeCloudSync({
    action: 'push',
    database: raw,
    fetchFn: async (_url, init) => {
      outgoing = String(init?.body ?? '')
      return new Response('', { status: 201 })
    },
  })
  const payload = JSON.parse(outgoing)
  for (const table of tables) {
    expect(payload.tables[table]).toBeUndefined()
    expect(backupAll(raw).tables[table].length).toBeGreaterThan(0)
  }
})
it('refuses incoming database metadata, values and views without changing local state', async () => {
  const { mkdtempSync } = await import('node:fs'),
    { tmpdir } = await import('node:os'),
    { join } = await import('node:path')
  const { initDb, getRawDb, backupAll, mergeBackup } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const { createStoredDatabase, changeStoredProperty, getStoredDatabase } =
    await import('../src/repos/databases')
  const { createStoredDatabaseRow } = await import('../src/repos/database-rows')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'dbinbound-')), 'db.sqlite') })
  const w = createPageWorkspace('Local', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'Original' }, db)
  d = changeStoredProperty(d.id, w.id, { action: 'add', name: 'Text', type: 'text' }, db)
  createStoredDatabaseRow(d.id, w.id, { values: { [d.properties[1].id]: 'Original' } }, db)
  const before = getStoredDatabase(d.id, w.id, db),
    raw = getRawDb(),
    incoming = backupAll(raw)
  incoming.tables.db_values[0].value = JSON.stringify('Foreign')
  incoming.tables.db_properties[0].name = 'Foreign'
  incoming.tables.db_views[0].name = 'Foreign'
  incoming.tables.databases[0].default_view_id = '0'.repeat(26)
  // A hostile file can carry a valid checksum, so re-stamp it: the merge guard must not rely on it.
  incoming.checksum = computeBackupChecksum(incoming.tables)
  await mergeBackup(incoming, raw)
  expect(getStoredDatabase(d.id, w.id, db)).toEqual(before)
})
