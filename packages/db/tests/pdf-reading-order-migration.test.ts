/**
 * Reading order per page (migration 412, spec 18/07 RAX-003). The id sits below migrations that shipped
 * before it (429, 430), so the case that matters is a database already past 412 without it: the runner
 * applies an unrecorded id whatever its neighbours, and replaying it keeps the corrections already stored.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { initDb } from '../src/index'
import { MIGRATIONS, runMigrations } from '../src/migrations'

const fresh = () => initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-rax003-mig-')), 'm.db') })

describe('reading order migration', () => {
  it('is registered once, in strictly increasing id order', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids.filter((id) => id === 412)).toHaveLength(1)
    expect([...ids].sort((a, b) => a - b)).toEqual(ids)
  })

  it('creates the table on a fresh database', async () => {
    const db = await fresh()
    const tables = db.$client
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as { name: string }[]
    expect(tables.map((t) => t.name)).toContain('pdf_reading_order')
  })

  it('applies to a database that is already past it, and only once', async () => {
    const db = await fresh()
    const raw = db.$client
    raw.exec('DELETE FROM schema_migrations WHERE id = 412')
    const first = runMigrations(raw, MIGRATIONS)
    expect(first.applied.map((a) => a.id)).toEqual([412])
    expect(runMigrations(raw, MIGRATIONS).applied).toEqual([])
  })

  it('keeps stored corrections when the step is replayed', async () => {
    const db = await fresh()
    const raw = db.$client
    raw.exec(
      `INSERT INTO pdf_reading_order (document_id, page, version, block_ids, created_at)
       VALUES ('doc-1', 2, 1, '["a","b"]', '2026-01-01T00:00:00.000Z');
       DELETE FROM schema_migrations WHERE id = 412;`,
    )
    expect(runMigrations(raw, MIGRATIONS).applied.map((a) => a.id)).toEqual([412])
    expect(
      raw.prepare('SELECT block_ids FROM pdf_reading_order WHERE document_id = ?').get('doc-1'),
    ).toEqual({ block_ids: '["a","b"]' })
  })
})
