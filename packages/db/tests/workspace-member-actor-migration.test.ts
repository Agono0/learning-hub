import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { workspaceMemberActorMigration } from '../src/migrations/431-workspace-member-actor'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

function old() {
  const raw = new Database(':memory:')
  raw.exec(`CREATE TABLE workspaces (id TEXT PRIMARY KEY, created_by TEXT NOT NULL);
    CREATE TABLE workspace_members (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, email TEXT NOT NULL,
      role TEXT NOT NULL, removed_at TEXT);
    INSERT INTO workspaces VALUES ('w1', 'actor-a'), ('w2', 'actor-b');
    INSERT INTO workspace_members VALUES
      ('m1', 'w1', 'a@x', 'owner', NULL),
      ('m2', 'w1', 'e@x', 'editor', NULL),
      ('m3', 'w2', 'b@x', 'owner', '2026-01-01'),
      ('m4', 'w2', 'c@x', 'owner', NULL);`)
  return raw
}

it('adds actor_id, backfills only the active owner row, and is idempotent', () => {
  const raw = old()
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  workspaceMemberActorMigration.up(ctx)
  workspaceMemberActorMigration.up(ctx)
  const rows = raw.prepare('SELECT id, actor_id FROM workspace_members ORDER BY id').all()
  expect(rows).toEqual([
    { id: 'm1', actor_id: 'actor-a' },
    { id: 'm2', actor_id: null },
    { id: 'm3', actor_id: null },
    { id: 'm4', actor_id: 'actor-b' },
  ])
})

it('is registered in numeric order', () => {
  expect(MIGRATIONS.some((m) => m.id === 431)).toBe(true)
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
})
