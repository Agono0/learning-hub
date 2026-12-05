import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { dualCodingSketchesMigration } from '../src/migrations/131-dual-coding-sketches'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

it('migration 131 is registered in order and creates the table idempotently', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.map((m) => m.id)).toContain(131)
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  dualCodingSketchesMigration.up(ctx)
  dualCodingSketchesMigration.up(ctx)
  const cols = (raw.pragma('table_info(dual_coding_sketches)') as { name: string }[]).map(
    (c) => c.name,
  )
  expect(cols).toEqual(['id', 'card_id', 'concept', 'elements', 'created_at'])
})
