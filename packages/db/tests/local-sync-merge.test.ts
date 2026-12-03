/**
 * Two-device merge fixtures for local sync (spec 26-local-sync LSYN-006/007/008 acceptance),
 * through the session merge binding over the existing `mergeBackup` engine.
 */
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { applyRemoteChangeSet } from '@learning-hub/core'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type RawSqliteHandle } from '../src/index'
import { backupAll } from '../src/backup'
import { createQuote, deleteQuote } from '../src/index'
import { createMergeBackupExecutor } from '../src/local-sync-merge'

function device() {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema })
  return { sqlite, raw, db }
}

const rows = (d: ReturnType<typeof device>, table: string) =>
  (d.sqlite.prepare(`SELECT count(*) c FROM "${table}"`).get() as { c: number }).c

describe('local sync merge over two devices', () => {
  it('applies a change set through the executor and reports session counts', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    createQuote({ text: 'Stay curious', author: 'Anon' })
    createQuote({ text: 'Second note', author: 'Anon' })

    const result = await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), backupAll(a.raw))
    expect(result).toMatchObject({ ok: true })
    if (result.ok) {
      expect(result.counts.inserted).toBeGreaterThanOrEqual(2)
      expect(result.counts.updated).toBe(0)
    }
    expect(rows(b, 'quotes')).toBe(2)
  })

  it('merging the same payload twice changes nothing the second time', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    createQuote({ text: 'Idempotent', author: 'Anon' })
    const payload = backupAll(a.raw)
    const executor = createMergeBackupExecutor(b.raw)

    const first = await applyRemoteChangeSet(executor, payload)
    const second = await applyRemoteChangeSet(executor, payload)
    expect(first.ok).toBe(true)
    expect(second).toMatchObject({ ok: true })
    if (first.ok && second.ok) {
      expect(second.counts.inserted).toBe(0)
      expect(second.counts.updated).toBe(0)
      expect(second.counts.tombstoned).toBe(0)
    }
    expect(rows(b, 'quotes')).toBe(1)
  })

  it('a delete through a caller-supplied handle records a tombstone the other side applies', async () => {
    const a = device()
    const b = device()
    const quote = createQuote({ text: 'Gone by handle', author: 'Anon' }, { db: a.db })
    const before = await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), backupAll(a.raw))
    expect(before.ok).toBe(true)
    expect(rows(b, 'quotes')).toBe(1)

    deleteQuote(quote.id, { db: a.db })
    const after = await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), backupAll(a.raw))
    expect(after.ok).toBe(true)
    // Before pendingTombstone honoured the handle, this row came back: the delete was never
    // recorded, so the other device still had it and the merge restored it.
    expect(rows(b, 'quotes')).toBe(0)
  })

  it('a delete with no handle still records its tombstone in the ambient database', async () => {
    const a = device()
    setDb(a.db)
    const quote = createQuote({ text: 'Gone ambiently', author: 'Anon' })
    expect(deleteQuote(quote.id)).toBe(true)
    const tomb = a.sqlite
      .prepare("SELECT count(*) c FROM sync_tombstones WHERE table_name = 'quotes'")
      .get() as { c: number }
    expect(tomb.c).toBe(1)
  })

  it('aborts on unknown tables with the names listed and no writes', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    createQuote({ text: 'Kept', author: 'Anon' })
    const payload = backupAll(a.raw) as { tables: Record<string, unknown[]> }
    payload.tables['future_cards'] = [{ id: 1 }]
    const before = rows(b, 'quotes')

    const result = await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), payload)
    expect(result).toMatchObject({ ok: false, stage: 'transfer', code: 'invalid-manifest' })
    if (!result.ok) expect(result.message).toContain('future_cards')
    expect(rows(b, 'quotes')).toBe(before)
  })

  it('a delete on device A removes the row on device B after one session', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    const quote = createQuote({ text: 'Gone soon', author: 'Anon' })

    // B learns the row, then A deletes it and B learns the delete (LSYN-007 acceptance).
    await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), backupAll(a.raw))
    expect(rows(b, 'quotes')).toBe(1)
    deleteQuote(quote.id)
    const result = await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), backupAll(a.raw))
    expect(result.ok).toBe(true)
    expect(rows(b, 'quotes')).toBe(0)
  })
})

describe('local sync merge logging', () => {
  it('leaves a merge report for a session merge, so it is not a silent path', async () => {
    const a = device()
    const b = device()
    setDb(a.db)
    createQuote({ text: 'Recorded merge', author: 'Anon' })
    await applyRemoteChangeSet(createMergeBackupExecutor(b.raw), backupAll(a.raw))
    const report = b.sqlite
      .prepare(
        `SELECT "source", "ok", "inserted" FROM "sync_merge_reports" ORDER BY "at" DESC, "rowid" DESC LIMIT 1`,
      )
      .get() as { source: string; ok: number; inserted: number } | undefined
    expect(report).toBeDefined()
    expect(report!.source).toBe('local-session')
    expect(report!.ok).toBe(1)
    expect(report!.inserted).toBeGreaterThanOrEqual(1)
    b.sqlite.close()
    a.sqlite.close()
  })
})
