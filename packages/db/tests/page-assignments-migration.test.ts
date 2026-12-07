/** Migration 753 (#5695): the assignment table is keyed by workspace and id, and runs twice cleanly. */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import type { RawSqliteHandle } from '../src/index'
import { MIGRATIONS } from '../src/migrations'
import { pageAssignmentsMigration } from '../src/migrations/753-page-assignments'
import { createMigrationContext } from '../src/migrations/runner'

describe('migration 753', () => {
  it('is registered in id order after 751', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toContain(753)
    expect(ids.indexOf(753)).toBeGreaterThan(ids.indexOf(751))
  })

  it('creates the table idempotently, and the same id may exist in two workspaces but not twice in one', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    pageAssignmentsMigration.up(ctx)
    pageAssignmentsMigration.up(ctx)
    const insert = raw.prepare(
      "INSERT INTO page_assignments (workspace_id, id, created_by, created_at) VALUES (?, 'essay-1', 'admin', 1)",
    )
    insert.run('WS-A')
    insert.run('WS-B')
    expect(() => insert.run('WS-A')).toThrow(/UNIQUE|PRIMARY/i)
    const row = raw
      .prepare("SELECT teacher_ids AS t FROM page_assignments WHERE workspace_id = 'WS-A'")
      .get() as {
      t: string
    }
    expect(row.t).toBe('[]')
  })
})
