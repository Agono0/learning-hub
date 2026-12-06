/**
 * Migration 716: `sources.workspace_id`, defaulted to the install's own workspace 'local'.
 *
 * Runs against an install that already holds rows in the old shape (the half an empty-database test
 * skips), then checks the write paths: the repo default, an explicit workspace, a trash and restore,
 * and a sync merge of a row written by a build that did not know the column.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { sourcesWorkspaceMigration } from '../src/migrations/716-sources-workspace'
import { getRawDb, initDb, setDb } from '../src/index'
import { createSource } from '../src/repos/reading'
import { listSourceTrash, restoreSource, trashSource } from '../src/repos/source-trash'
import { mergeBackup } from '../src/sync'

/** The install's own workspace: every row these tests write is 'local' (716's default). */
const WS = 'local'

/** `sources` as it was before 716 (see sources-shape-before-workspace-id.test.ts). */
const OLD_SOURCES = `CREATE TABLE \`sources\` (
  \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  \`kind\` text NOT NULL,
  \`title\` text NOT NULL,
  \`url\` text,
  \`content\` text NOT NULL,
  \`priority\` real NOT NULL DEFAULT 50,
  \`position\` integer NOT NULL DEFAULT 0,
  \`position_word\` integer,
  \`status\` text NOT NULL DEFAULT 'queued',
  \`added_at\` text NOT NULL,
  \`last_read_at\` text
)`

async function freshDb() {
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'src-ws-')), 'db.sqlite') })
  setDb(db)
  return db
}

describe('sources.workspace_id', () => {
  it('adds the column to an install that already holds rows, keeps them, and is idempotent', () => {
    const raw = new Database(join(mkdtempSync(join(tmpdir(), 'src-old-')), 'old.sqlite'))
    raw.exec(OLD_SOURCES)
    raw
      .prepare(
        `INSERT INTO sources (id, kind, title, content, added_at) VALUES (1, 'text', 'Notes', 'body', '2026-12-01T08:00:00.000Z')`,
      )
      .run()
    sourcesWorkspaceMigration.up(createMigrationContext(raw as never))
    sourcesWorkspaceMigration.up(createMigrationContext(raw as never))
    const col = (
      raw.prepare(`PRAGMA table_info("sources")`).all() as { name: string; type: string }[]
    ).filter((c) => c.name === 'workspace_id')
    expect(col).toEqual([
      expect.objectContaining({ type: 'TEXT', notnull: 1, dflt_value: "'local'" }),
    ])
    expect(raw.prepare('SELECT id, title, workspace_id FROM sources').all()).toEqual([
      { id: 1, title: 'Notes', workspace_id: 'local' },
    ])
  })

  it('leaves a database with no sources table alone', () => {
    const raw = new Database(':memory:')
    sourcesWorkspaceMigration.up(createMigrationContext(raw as never))
    expect(raw.prepare(`PRAGMA table_info("sources")`).all()).toEqual([])
  })

  it('createSource writes local by default and the named workspace when given one', async () => {
    const db = await freshDb()
    const plain = createSource({ title: 'A', content: 'a' }, { db })
    const named = createSource({ title: 'B', content: 'b', workspaceId: 'ws-1' }, { db })
    expect(plain.workspaceId).toBe('local')
    expect(named.workspaceId).toBe('ws-1')
  })

  it('a trashed source comes back in the workspace it left, and no other workspace reaches it', async () => {
    const db = await freshDb()
    const src = createSource({ title: 'C', content: 'c', workspaceId: 'ws-2' }, { db })
    expect(trashSource(src.id, { workspaceId: WS, db })).toBeNull()
    const trash = trashSource(src.id, { workspaceId: 'ws-2', db })
    expect(trash).not.toBeNull()
    expect(listSourceTrash({ workspaceId: WS, db })).toEqual([])
    expect(listSourceTrash({ workspaceId: 'ws-2', db })).toHaveLength(1)
    expect(restoreSource(trash!.id, { workspaceId: WS, db })).toEqual({
      ok: false,
      reason: 'not-found',
    })
    expect(restoreSource(trash!.id, { workspaceId: 'ws-2', db }).ok).toBe(true)
    expect(getRawDb().prepare('SELECT workspace_id FROM sources WHERE id = ?').get(src.id)).toEqual(
      { workspace_id: 'ws-2' },
    )
  })

  it('a sync merge of a row from a build without the column lands in local', async () => {
    await freshDb()
    const row = {
      id: 91,
      kind: 'text',
      title: 'From an older build',
      url: null,
      content: 'x',
      priority: 50,
      position: 0,
      position_word: null,
      status: 'queued',
      added_at: '2026-12-02T08:00:00.000Z',
      last_read_at: null,
    }
    await mergeBackup(
      { version: 1, exportedAt: '2026-12-03T00:00:00.000Z', tables: { sources: [row] } },
      getRawDb(),
    )
    expect(getRawDb().prepare('SELECT workspace_id FROM sources WHERE id = 91').get()).toEqual({
      workspace_id: 'local',
    })
    await mergeBackup(
      {
        version: 1,
        exportedAt: '2026-12-03T00:00:00.000Z',
        tables: {
          sources: [{ ...row, id: 92, title: 'From a named workspace', workspace_id: 'ws-3' }],
        },
      },
      getRawDb(),
    )
    expect(getRawDb().prepare('SELECT workspace_id FROM sources WHERE id = 92').get()).toEqual({
      workspace_id: 'ws-3',
    })
  })
})
