import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import type { RawSqliteHandle } from '../src/index'
import { runMigrations, type Migration } from '../src/migrations'
import {
  BackfillBlockedError,
  runBackfill,
  type BackfillSpec,
} from '@learning-hub/core/integrity/backfill-run'

/**
 * REL-1005: the verification runs with the migration that copies the data. A mismatch, or a scan
 * that stopped at its bound before reading the table, rolls the whole migration back and is not
 * recorded as applied; the result is kept in `migration_verifications` either way.
 */

function handle(): { raw: RawSqliteHandle; sqlite: Database.Database } {
  const sqlite = new Database(':memory:')
  sqlite.exec(`CREATE TABLE "cards" ("id" TEXT PRIMARY KEY, "legacy_skill" TEXT, "skill_id" TEXT)`)
  return { raw: sqlite as unknown as RawSqliteHandle, sqlite }
}

function copyMigration(
  id: number,
  spec: Partial<BackfillSpec>,
  copyWhere = '1 = 1',
  name = `copy-${id}`,
): Migration {
  return {
    id,
    name,
    up(ctx) {
      // A backfill that skips a row is the half fill the check exists to catch.
      ctx.raw.exec(`UPDATE "cards" SET "skill_id" = "legacy_skill" WHERE ${copyWhere}`)
    },
    verify(ctx) {
      return runBackfill(ctx.raw, {
        migration: name,
        table: 'cards',
        newColumn: 'skill_id',
        sourceColumn: 'legacy_skill',
        ...spec,
      })
    },
  }
}

function seed(raw: RawSqliteHandle, rows: [string, string | null, string | null][]): void {
  const insert = raw.prepare(
    'INSERT INTO "cards" ("id", "legacy_skill", "skill_id") VALUES (?, ?, ?)',
  )
  for (const row of rows) insert.run(...row)
}

function verifications(raw: RawSqliteHandle): { verdict: string; mismatched: number }[] {
  return raw
    .prepare('SELECT "verdict", "mismatched" FROM "migration_verifications" ORDER BY "id"')
    .all() as { verdict: string; mismatched: number }[]
}

describe('REL-1005 a half fill blocks the migration', () => {
  it('rolls the migration back, does not record it, and keeps the blocked result', () => {
    const { raw, sqlite } = handle()
    seed(raw, [
      ['a', 'x', 'x'],
      ['b', 'y', null],
    ])
    const later = { id: 9002, name: 'later', up: () => {} }

    expect(() =>
      runMigrations(raw, [copyMigration(9001, { limit: 100 }, `"id" <> 'b'`), later]),
    ).toThrow(BackfillBlockedError)

    const applied = raw.prepare('SELECT "id" FROM "schema_migrations"').all() as { id: number }[]
    expect(applied.map((row) => row.id)).not.toContain(9001)
    // The next migration never ran: one bad backfill does not let the contract step through.
    expect(applied.map((row) => row.id)).not.toContain(9002)
    expect(verifications(raw)).toEqual([{ verdict: 'blocked', mismatched: 1 }])
    sqlite.close()
  })

  it('leaves the old column in place, so the contract step cannot drop it', () => {
    const { raw, sqlite } = handle()
    seed(raw, [['a', 'x', null]])
    const drop: Migration = {
      id: 9002,
      name: 'drop-legacy',
      up(ctx) {
        ctx.raw.exec('ALTER TABLE "cards" DROP COLUMN "legacy_skill"')
      },
    }

    expect(() =>
      runMigrations(raw, [copyMigration(9001, { limit: 100 }, `"id" <> 'a'`), drop]),
    ).toThrow(BackfillBlockedError)
    const columns = (raw.pragma('table_info("cards")') as { name: string }[]).map((c) => c.name)
    expect(columns).toContain('legacy_skill')
    sqlite.close()
  })

  it('records the first five disagreeing ids with the result', () => {
    const { raw, sqlite } = handle()
    seed(raw, [
      ['a', 'x', null],
      ['b', 'x', null],
      ['c', 'x', null],
      ['d', 'x', null],
      ['e', 'x', null],
      ['f', 'x', null],
    ])
    try {
      runMigrations(raw, [copyMigration(9001, { limit: 100 }, '0 = 1')])
    } catch (err) {
      expect(err).toBeInstanceOf(BackfillBlockedError)
      expect((err as BackfillBlockedError).run.result.sampleIds).toEqual(['a', 'b', 'c', 'd', 'e'])
      expect((err as BackfillBlockedError).run.result.compared).toBe(6)
    }
    sqlite.close()
  })
})

describe('REL-1005 a bounded check that stopped early does not pass', () => {
  it('blocks when the scan hit its limit, even with no mismatch in the rows it read', () => {
    const { raw, sqlite } = handle()
    seed(raw, [
      ['a', 'x', 'x'],
      ['b', 'y', 'y'],
      ['c', 'z', null],
    ])
    // Limit 2 reads the two clean rows and stops; the third row disagrees and was never read.
    expect(() => runMigrations(raw, [copyMigration(9001, { limit: 2 }, `"id" <> 'c'`)])).toThrow(
      BackfillBlockedError,
    )
    expect(verifications(raw)[0]).toEqual({ verdict: 'blocked', mismatched: 0 })
    sqlite.close()
  })
})

describe('REL-1005 a clean backfill is recorded with its migration', () => {
  it('applies the migration and keeps a passing result', () => {
    const { raw, sqlite } = handle()
    seed(raw, [
      ['a', 'x', null],
      ['b', 'y', null],
    ])
    const report = runMigrations(raw, [copyMigration(9001, { limit: 100 })])
    expect(report.applied.map((row) => row.name)).toEqual(['copy-9001'])
    expect(verifications(raw)).toEqual([{ verdict: 'pass', mismatched: 0 }])
    const copied = raw.prepare('SELECT "skill_id" FROM "cards" ORDER BY "id"').all() as {
      skill_id: string
    }[]
    expect(copied.map((row) => row.skill_id)).toEqual(['x', 'y'])
    sqlite.close()
  })

  it('records the batch count and the per-batch counts', () => {
    const { raw, sqlite } = handle()
    seed(raw, [
      ['a', 'x', null],
      ['b', 'y', null],
      ['c', 'z', null],
    ])
    runMigrations(raw, [copyMigration(9001, { limit: 100, batchSize: 2 })])
    const row = raw
      .prepare('SELECT "batch_count", "batches" FROM "migration_verifications"')
      .get() as { batch_count: number; batches: string }
    expect(row.batch_count).toBe(2)
    expect(JSON.parse(row.batches)).toEqual([2, 1])
    sqlite.close()
  })
})
