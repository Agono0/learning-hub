import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { spatialAttemptsMigration } from '../src/migrations/130-spatial-attempts'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

it('migration 130 is registered in order and creates the table idempotently', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.map((m) => m.id)).toContain(130)
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  spatialAttemptsMigration.up(ctx)
  spatialAttemptsMigration.up(ctx)
  const cols = (raw.pragma('table_info(spatial_attempts)') as { name: string }[]).map((c) => c.name)
  expect(cols).toEqual([
    'id',
    'trial_id',
    'user_response_congruent',
    'is_correct',
    'reaction_time_ms',
    'angular_disparity_deg',
    'created_at',
  ])
  const idx = (raw.pragma('index_list(spatial_attempts)') as { name: string }[]).map((i) => i.name)
  expect(idx).toContain('spatial_attempts_created_idx')
})
