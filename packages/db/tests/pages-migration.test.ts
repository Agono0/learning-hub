import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { pagesWorkspacesMigration } from '../src/migrations/044-pages-workspaces'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'
import { computeBackupChecksum } from '../src/backup-checksum'
it('adds only page tables idempotently and preserves legacy note bytes', () => {
  const raw = new Database(':memory:')
  raw.exec(
    "CREATE TABLE notes(id INTEGER PRIMARY KEY, title TEXT, content TEXT); INSERT INTO notes VALUES(1, 'Original', 'body');",
  )
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  pagesWorkspacesMigration.up(ctx)
  pagesWorkspacesMigration.up(ctx)
  expect(raw.prepare('SELECT * FROM notes').get()).toEqual({
    id: 1,
    title: 'Original',
    content: 'body',
  })
  for (const name of [
    'page_workspaces',
    'workspace_pages',
    'workspace_page_bodies',
    'workspace_page_aliases',
    'workspace_page_links',
  ])
    expect(ctx.hasTable(name)).toBe(true)
  raw.close()
})

it('preserves local backups but strips pages from the actual outbound cloud payload', async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { initDb, getRawDb, backupAll, saveSyncConfig, executeCloudSync } =
    await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const { createStoredPage, updateStoredPage } = await import('../src/repos/pages')
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pages-sync-')), 'db.sqlite') })
  const workspace = createPageWorkspace('Local only', db)
  const page = createStoredPage({ workspaceId: workspace.id, title: 'Private local page' }, db)
  updateStoredPage(page.id, workspace.id, { markdown: 'Edited so a history version exists' }, db)
  const raw = getRawDb()
  expect(backupAll(raw).tables.workspace_pages).toHaveLength(1)
  expect(backupAll(raw).tables.page_snapshots.length).toBeGreaterThan(0)
  saveSyncConfig(
    {
      provider: 'webdav',
      config: { url: 'https://sync.invalid/pages.json', username: 'test', password: 'test' },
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
  const snapshot = JSON.parse(outgoing)
  for (const table of [
    'page_workspaces',
    'workspace_pages',
    'workspace_page_bodies',
    'workspace_page_aliases',
    'workspace_page_links',
    'workspace_blocks',
    'page_snapshots',
    'history_restores',
  ])
    expect(snapshot.tables[table]).toBeUndefined()
  expect(backupAll(raw).tables.workspace_pages).toHaveLength(1)
  expect(backupAll(raw).tables.workspace_blocks).toBeDefined()
  // Page history stays in local backups like the other page tables.
  expect(backupAll(raw).tables.page_snapshots).toBeDefined()
  expect(backupAll(raw).tables.history_restores).toBeDefined()
})

it('refuses inbound page rows while leaving local pages intact', async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { initDb, getRawDb, backupAll, mergeBackup } = await import('../src/index')
  const { createPageWorkspace } = await import('../src/repos/workspaces')
  const { createStoredPage, getStoredPage } = await import('../src/repos/pages')
  const db = await initDb({
    path: join(mkdtempSync(join(tmpdir(), 'pages-inbound-')), 'db.sqlite'),
  })
  const w = createPageWorkspace('Local', db),
    page = createStoredPage({ workspaceId: w.id, title: 'Original' }, db)
  const raw = getRawDb(),
    incoming = backupAll(raw)
  incoming.tables.workspace_pages[0].title = 'Foreign overwrite'
  incoming.checksum = computeBackupChecksum(incoming.tables) // hostile file with a valid stamp
  await mergeBackup(incoming, raw)
  expect(getStoredPage(page.id, w.id, db).page.title).toBe('Original')
})
