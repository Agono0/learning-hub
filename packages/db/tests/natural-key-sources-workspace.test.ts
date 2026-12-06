/**
 * The natural key for a reading source carries its workspace (#3015).
 *
 * A source used to be keyed on title and added_at alone, so two workspaces' rows with the same
 * title and the same timestamp were one record: the merge kept one and dropped the other's content.
 * Harmless while every row is 'local', wrong the moment a second value exists in the column.
 *
 * Keys are derived locally from row content and never travel on the wire, so this formula changes
 * nothing on any row. What does travel is `sync_tombstones`, which stores the key string, so the
 * old shape stays readable through `legacyRecordNaturalKeys` - and only for a 'local' row, which is
 * the only row a build without the column could have written.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { applyRemoteChangeSet } from '@learning-hub/core'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type LearningHubDB, type RawSqliteHandle } from '../src/index'
import { createSource } from '../src/repos/reading'
import { recordDeletionTombstone } from '../src/repos/sync-meta'
import { backupAll } from '../src/backup'
import { createMergeBackupExecutor } from '../src/local-sync-merge'
import { computeRecordNaturalKey } from '../src/sync'

type Device = { sqlite: Database.Database; raw: RawSqliteHandle; db: LearningHubDB }

function device(): Device {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema }) as unknown as LearningHubDB
  setDb(db)
  return { sqlite, raw, db }
}

function storedKey(db: LearningHubDB, id: number): string | null {
  const row = db.$client.prepare(`SELECT * FROM "sources" WHERE id = ?`).get(id) as
    Record<string, unknown> | undefined
  return row ? computeRecordNaturalKey('sources', row) : null
}

function count(db: LearningHubDB): number {
  return (db.$client.prepare(`SELECT count(*) AS n FROM "sources"`).get() as { n: number }).n
}

/** One pairwise session: the source's whole backup is applied to the target. */
async function sync(from: Device, to: Device) {
  return applyRemoteChangeSet(createMergeBackupExecutor(to.raw), backupAll(from.raw))
}

const SAME_MS = '2026-12-01T10:00:00.000Z'

describe('a source is keyed by its workspace', () => {
  it('gives two workspaces rows with the same title and added_at different keys', () => {
    const d = device()
    const home = createSource({ title: 'Deep Work', content: 'a', addedAt: SAME_MS }, { db: d.db })
    const tenant = createSource(
      { title: 'Deep Work', content: 'b', addedAt: SAME_MS, workspaceId: 'ws-1' },
      { db: d.db },
    )

    expect(storedKey(d.db, home.id)).toBe(`ws:local:title:Deep Work:created:${SAME_MS}`)
    expect(storedKey(d.db, tenant.id)).toBe(`ws:ws-1:title:Deep Work:created:${SAME_MS}`)
    expect(storedKey(d.db, home.id)).not.toBe(storedKey(d.db, tenant.id))
  })

  it('keys a row written before the column as the install own workspace', () => {
    // A backup row from a build that did not know `workspace_id`, and a snapshot taken before 716:
    // the row it names is the install's, the value the column itself defaults to.
    expect(computeRecordNaturalKey('sources', { title: 'Deep Work', added_at: SAME_MS })).toBe(
      `ws:local:title:Deep Work:created:${SAME_MS}`,
    )
    expect(
      computeRecordNaturalKey('sources', {
        title: 'Deep Work',
        added_at: SAME_MS,
        workspace_id: null,
      }),
    ).toBe(`ws:local:title:Deep Work:created:${SAME_MS}`)
  })
})

describe('a merge of two workspaces rows', () => {
  it('keeps both when the title and the added_at are the same', async () => {
    const a = device()
    const b = device()
    createSource({ title: 'Deep Work', content: 'home copy', addedAt: SAME_MS }, { db: a.db })
    createSource(
      { title: 'Deep Work', content: 'tenant copy', addedAt: SAME_MS, workspaceId: 'ws-1' },
      { db: b.db },
    )

    await sync(a, b)

    expect(count(b.db)).toBe(2)
    expect(
      b.db.$client
        .prepare(`SELECT workspace_id, content FROM "sources" ORDER BY workspace_id`)
        .all(),
    ).toEqual([
      { workspace_id: 'local', content: 'home copy' },
      { workspace_id: 'ws-1', content: 'tenant copy' },
    ])
  })
})

describe('tombstones written by a device still on the old key formula', () => {
  it('keeps a deleted source deleted', async () => {
    const a = device()
    const b = device()
    const src = createSource({ title: 'Deep Work', content: 'a', addedAt: SAME_MS }, { db: a.db })

    // What a pre-upgrade device wrote for this source: the old shape, with no workspace in it.
    recordDeletionTombstone('sources', `title:Deep Work:created:${SAME_MS}`, b.raw)

    await sync(a, b)

    expect(count(b.db)).toBe(0)
    expect(src.id).toBeGreaterThan(0)
  })

  it('does not apply it to a tenant row that build never named', async () => {
    const a = device()
    const b = device()
    createSource(
      { title: 'Deep Work', content: 'b', addedAt: SAME_MS, workspaceId: 'ws-1' },
      { db: a.db },
    )

    recordDeletionTombstone('sources', `title:Deep Work:created:${SAME_MS}`, b.raw)

    await sync(a, b)

    expect(count(b.db)).toBe(1)
  })
})
