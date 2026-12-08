/**
 * Versioned, idempotent schema migrations — one runner for both drivers
 * (better-sqlite3 on Node, sqlite-wasm in the native apps' webview worker).
 *
 * ## Why migrations look like this
 *
 * Tables are CREATED from `schema.ts` by two different tools:
 * - Node: `drizzle-kit push` (CLI), which already includes every column.
 * - Webview: `apps/web/src/hub/schema-ddl.ts` (runtime DDL from the same schema).
 *
 * So a fresh database already has the newest columns, while an existing one
 * does not. Every migration step must therefore be *idempotent* — "add this
 * column IF it is missing", "create this index IF NOT EXISTS" — and the runner
 * records each applied migration in `schema_migrations` so steps run once per
 * database, in order, inside a transaction.
 *
 * ## The one rule
 *
 * `schema.ts` is the source of truth. A migration only brings EXISTING
 * databases up to what `schema.ts` already declares — never invent a column
 * here that the schema does not have.
 */
import type { RawSqliteHandle } from '../client'
import {
  BackfillBlockedError,
  blocksContractStep,
  ensureBackfillRecordTable,
  recordBackfillResult,
  type BackfillRun,
} from '@learning-hub/core/integrity/backfill-run'

/** Helpers handed to every migration step (all idempotent). */
export interface MigrationContext {
  /** The raw connection, for anything the helpers do not cover. */
  raw: RawSqliteHandle
  /** True when the table exists. */
  hasTable(table: string): boolean
  /** True when the column exists on the table (false when the table is missing). */
  hasColumn(table: string, column: string): boolean
  /**
   * `ALTER TABLE … ADD COLUMN` unless the column (or the whole table) is
   * missing/present. `definition` is everything after the column name,
   * e.g. `"TEXT"` or `"INTEGER NOT NULL DEFAULT 0"`. Returns true when added.
   */
  addColumn(table: string, column: string, definition: string): boolean
  /** `CREATE [UNIQUE] INDEX IF NOT EXISTS`, skipped when the table is missing. */
  createIndex(name: string, table: string, columns: string[], opts?: { unique?: boolean }): void
}

/** One versioned migration. `id` is a zero-padded, strictly increasing number. */
export interface Migration {
  id: number
  /** Short kebab-case name, e.g. 'curriculum-slugs'. */
  name: string
  up(ctx: MigrationContext): void
  /**
   * REL-1005: a migration that copies data states how to check the copy, and the runner executes
   * that check in the same transaction as `up`. A mismatch — or a scan that stopped at its bound
   * before reading the table — throws, so the transaction rolls back and the migration is not
   * recorded: the old column is not dropped while rows disagree, and no half fill is remembered as
   * done. The result is written to `migration_verifications` either way (rule 8), the blocked row
   * surviving the rollback because the runner writes it after the transaction has ended.
   */
  verify?(ctx: MigrationContext): BackfillRun
  /**
   * True when the step rebuilds a table other tables reference.
   *
   * SQLite performs an implicit `DELETE FROM` before a `DROP TABLE` when foreign keys are on, so a
   * rebuild of a parent cascades into its children. `PRAGMA foreign_keys` is ignored inside a
   * transaction, and the runner owns the transaction, so the runner turns it off around the step and
   * restores it in a `finally`, the same way `client.ts` does around its own rebuild: a connection
   * must never be left running without FK checks because a migration threw.
   */
  foreignKeysOff?: boolean
}

/** Result of a run — which migrations were applied just now. */
export interface MigrationReport {
  applied: { id: number; name: string }[]
  /** Highest migration id now recorded in the database. */
  version: number
}

const quote = (identifier: string) => `"${identifier.replace(/"/g, '""')}"`

/** Build the idempotent helper set over one raw connection. */
export function createMigrationContext(raw: RawSqliteHandle): MigrationContext {
  const hasTable = (table: string) =>
    raw.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table) !==
    undefined

  const hasColumn = (table: string, column: string) => {
    if (!hasTable(table)) return false
    const cols = raw.pragma(`table_info(${quote(table)})`) as { name: string }[]
    return cols.some((c) => c.name === column)
  }

  return {
    raw,
    hasTable,
    hasColumn,
    addColumn(table, column, definition) {
      if (!hasTable(table) || hasColumn(table, column)) return false
      try {
        raw.exec(`ALTER TABLE ${quote(table)} ADD COLUMN ${quote(column)} ${definition};`)
        return true
      } catch (err) {
        // Several processes may race the same one-time migration on a shared
        // file: the loser re-checks and carries on if the winner added it.
        if (hasColumn(table, column)) return false
        throw err
      }
    },
    createIndex(name, table, columns, opts) {
      if (!hasTable(table)) return
      const unique = opts?.unique ? 'UNIQUE ' : ''
      raw.exec(
        `CREATE ${unique}INDEX IF NOT EXISTS ${quote(name)} ON ${quote(table)}(${columns.map(quote).join(', ')});`,
      )
    },
  }
}

/**
 * Fail fast on a malformed registry: unordered or duplicate ids, and two
 * entries sharing a name.
 *
 * This runs on the production path (`ensureSchema` -> `runMigrations`), so a
 * registry broken by a bad merge throws at open time instead of applying a
 * duplicate step against a user's database.
 *
 * What it cannot see, and does not pretend to: the filesystem. "Every
 * migration file is registered" and "this entry's file still exists" are
 * properties of the tree, not of the array, so they are checked at test time in
 * `tests/migration-registration.test.ts`. A name that matches no file at all
 * passes here.
 */
export function assertMigrationOrder(migrations: readonly Migration[]): void {
  const firstIdByName = new Map<string, number>()
  for (let i = 0; i < migrations.length; i++) {
    const migration = migrations[i]!
    if (i > 0 && migration.id <= migrations[i - 1]!.id) {
      throw new Error(
        `migrations must have strictly increasing ids: ${migrations[i - 1]!.id} then ${migration.id}`,
      )
    }
    const seenId = firstIdByName.get(migration.name)
    if (seenId !== undefined) {
      throw new Error(
        `two migrations share the name "${migration.name}": ids ${seenId} and ${migration.id}`,
      )
    }
    firstIdByName.set(migration.name, migration.id)
  }
}

/**
 * Apply every migration whose id is not yet recorded, in id order. Each
 * migration runs in its own `BEGIN IMMEDIATE` transaction together with its
 * bookkeeping row, so a crash never leaves a half-applied step recorded — and
 * concurrent openers of the same database file (test workers, dev server +
 * CLI) serialize on the write lock instead of racing: the loser waits at BEGIN
 * (busy handler honored), then re-checks and skips the step the winner just
 * recorded. A deferred BEGIN would do the opposite — read a snapshot, then
 * fail its first write with SQLITE_BUSY once the winner commits mid-flight.
 */
/**
 * The ids of the steps that are still to run and declare `foreignKeysOff`.
 *
 * A caller that wraps the whole pass in one transaction has to know this *before* it opens that
 * transaction: SQLite ignores `PRAGMA foreign_keys` inside one, so the toggle below - correct for a
 * caller running outside a transaction - is a no-op for it. `client.ts`'s create pass is such a
 * caller, and it is the only path the app boots through.
 */
export function pendingForeignKeysOff(
  raw: RawSqliteHandle,
  migrations: readonly Migration[],
): number[] {
  let done: Set<number>
  try {
    done = new Set(
      (raw.prepare('SELECT id FROM schema_migrations').all() as { id: number }[]).map((r) => r.id),
    )
  } catch {
    // No schema_migrations yet: a fresh database, so every step is pending.
    done = new Set()
  }
  return migrations.filter((m) => m.foreignKeysOff === true && !done.has(m.id)).map((m) => m.id)
}

export function runMigrations(
  raw: RawSqliteHandle,
  migrations: readonly Migration[],
): MigrationReport {
  assertMigrationOrder(migrations)
  raw.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL
  );`)
  // REL-1005 rule 8: the verification table is bookkeeping beside `schema_migrations`, created here
  // so the first migration that verifies has somewhere to write, whatever order the schema ships in.
  ensureBackfillRecordTable(raw)

  const done = new Set(
    (raw.prepare('SELECT id FROM schema_migrations').all() as { id: number }[]).map((r) => r.id),
  )
  const ctx = createMigrationContext(raw)
  const recorded = raw.prepare('SELECT 1 FROM schema_migrations WHERE id = ?')
  const record = raw.prepare(
    'INSERT OR IGNORE INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)',
  )
  const applied: MigrationReport['applied'] = []

  for (const migration of migrations) {
    if (done.has(migration.id)) continue
    const fkBefore = (raw.pragma('foreign_keys') as { foreign_keys: number }[])[0]?.foreign_keys === 1
    if (migration.foreignKeysOff && fkBefore) raw.pragma('foreign_keys = OFF')
    try {
      const appliedNow = raw
        .transaction((): boolean => {
          // Re-check under the write lock: another runner may have applied this
          // exact step while this one waited for it (done was read before that).
          if (recorded.get(migration.id) !== undefined) return false
          migration.up(ctx)
          if (migration.verify) {
            const run = migration.verify(ctx)
            // Recorded inside the transaction, so a passing result commits with the migration it
            // describes. A blocked one rolls back with it and is written again below.
            recordBackfillResult(raw, run)
            if (blocksContractStep(run)) throw new BackfillBlockedError(migration.name, run)
          }
          record.run(migration.id, migration.name, new Date().toISOString())
          return true
        })
        .immediate()
      if (appliedNow) applied.push({ id: migration.id, name: migration.name })
    } catch (err) {
      // REL-1005 rule 8: a blocked verification is the result a reader most needs, so it is kept
      // after the rollback rather than lost with the transaction that found it.
      if (err instanceof BackfillBlockedError) {
        recordBackfillResult(raw, err.run)
      }
      throw err
    } finally {
      if (migration.foreignKeysOff && fkBefore) {
        raw.pragma('foreign_keys = ON')
        const restored = (raw.pragma('foreign_keys') as { foreign_keys: number }[])[0]?.foreign_keys
        if (restored !== 1) {
          throw new Error(`foreign_keys pragma failed to restore after migration ${migration.id}`)
        }
      }
    }
  }

  const version =
    (raw.prepare('SELECT max(id) AS v FROM schema_migrations').get() as { v: number | null }).v ?? 0
  return { applied, version }
}
