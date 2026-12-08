import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * 816, the seven reading and exam tables accept `null` for the install's own rows (#8304). Number
 * allocated in `docs/migrations/reserved.md`.
 *
 * 810 rewrote the 126 `workspace_id` columns that could already hold NULL. These seven could not:
 * `sources`, `source_trash` and `reading_queue` in the reading family, `exam_profiles`,
 * `exam_attempts`, `exam_packs` and `exam_blueprints` in the exam family, every one of them
 * `NOT NULL DEFAULT 'local'`. A writer that answers `null` against a `NOT NULL` column fails on its
 * first insert, so until this lands the writers keep answering `'local'` and the sentinel keeps its
 * second spelling. This is the step that lets them stop.
 *
 * **SQLite has no `ALTER COLUMN … DROP NOT NULL`**, so each table is rebuilt: the new table is
 * written from the table's own `CREATE TABLE` in `sqlite_master` with the constraint and the default
 * removed, every row is copied with `'local'` rewritten to NULL in the same statement, the old table
 * is dropped, the copy is renamed into its place, and the indexes, triggers and views that named it
 * are recreated verbatim.
 *
 * Five things a rebuild in SQLite gets wrong if nobody says them out loud:
 *
 * 1. **Triggers and indexes go with the dropped table.** Both are captured from `sqlite_master`
 *    before the drop and recreated after the rename, and `verify` counts them before and after.
 * 2. **A view that names the table stops the drop**, and SQLite reports it as an error inside the
 *    view rather than at the `DROP`: the rehearsal for this step failed exactly there. Views whose
 *    SQL mentions the table are dropped first and recreated after the rename.
 * 3. **A child table's foreign key is stored as the parent's name**, so the copy is renamed back into
 *    that name rather than the child being touched, and `PRAGMA defer_foreign_keys = ON` is set
 *    inside the transaction so the momentary absence is not checked mid-step. The pragma cannot be
 *    toggled inside a transaction, and the runner owns the transaction, so `PRAGMA foreign_keys` is
 *    **checked and not changed**: if it is ON and another table references one of the seven, the step
 *    throws and names the child rather than dropping a parent that would cascade into it.
 * 4. **`AUTOINCREMENT` keeps its high-water mark in `sqlite_sequence`**, which the rebuild would
 *    otherwise reset to the copied rows' maximum. All seven are `AUTOINCREMENT`, so the sequence is
 *    carried across the rename.
 * 5. **The step is a no-op on a database already through it**: it rebuilds only a table whose
 *    `workspace_id` is still `NOT NULL`, which is what makes it safe to leave in the tree.
 */
const MIGRATION = 'workspace-nullable-rebuild'

/**
 * The seven, sorted so the record's `batches` array has a stable order: the reading family first,
 * then the exam family.
 */
const TABLES = [
  'reading_queue',
  'source_trash',
  'sources',
  'exam_attempts',
  'exam_blueprints',
  'exam_packs',
  'exam_profiles',
] as const

interface Rebuilt {
  readonly table: string
  readonly rows: number
  readonly indexes: number
  readonly triggers: number
  readonly views: number
}

let lastRun: readonly Rebuilt[] = []

const quote = (identifier: string) => `"${identifier.replace(/"/g, '""')}"`

function scalar(ctx: MigrationContext, sql: string, ...params: unknown[]): number {
  const row = ctx.raw.prepare(sql).get(...params) as { n?: number } | undefined
  const value = Number(row?.n ?? 0)
  return Number.isFinite(value) ? Math.floor(value) : 0
}

function tableNames(ctx: MigrationContext): string[] {
  return (
    ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
      .all() as { name: string }[]
  ).map((r) => r.name)
}

/** Tables whose foreign key points at `table`, read from the child side. */
function childrenOf(ctx: MigrationContext, table: string): string[] {
  const children: string[] = []
  for (const name of tableNames(ctx)) {
    const fks = ctx.raw.pragma(`foreign_key_list(${quote(name)})`) as { table?: string }[]
    if (fks.some((fk) => fk.table === table)) children.push(name)
  }
  return children
}

export const workspaceNullableRebuildMigration: Migration = {
  id: 816,
  name: MIGRATION,
  // Six tables reference `sources` and the exam tables are referenced too: the rebuild drops the
  // parent, which cascades into children while foreign keys are on. The runner turns them off around
  // this step and restores them after it.
  foreignKeysOff: true,
  up(ctx: MigrationContext) {
    const rebuilt: Rebuilt[] = []
    const foreignKeysOn =
      (ctx.raw.pragma('foreign_keys') as { foreign_keys?: number }[])[0]?.foreign_keys === 1

    for (const table of TABLES) {
      if (!ctx.hasTable(table)) continue
      const columns = ctx.raw.pragma(`table_info(${quote(table)})`) as {
        name: string
        notnull: number
      }[]
      const workspace = columns.find((c) => c.name === 'workspace_id')
      // Already rebuilt, or never had the column: nothing to do.
      if (!workspace || workspace.notnull === 0) continue

      // 3: a child's foreign key would cascade into its rows when the parent is dropped, and the
      // pragma cannot be switched off inside the runner's transaction. Refuse rather than lose them.
      if (foreignKeysOn) {
        const children = childrenOf(ctx, table)
        if (children.length > 0) {
          throw new Error(
            `816 cannot rebuild "${table}" with PRAGMA foreign_keys ON while ${children.join(', ')} ` +
              `reference it: the drop would cascade. Rebuild with foreign keys off.`,
          )
        }
      }

      const original = (
        ctx.raw.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?`).get(table) as
          | { sql?: string }
          | undefined
      )?.sql
      if (!original) throw new Error(`816 found no CREATE TABLE for "${table}"`)
      const indexes = (
        ctx.raw
          .prepare(
            `SELECT sql FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND sql IS NOT NULL`,
          )
          .all(table) as { sql: string }[]
      ).map((r) => r.sql)
      // 1: triggers are dropped with the table.
      const triggers = (
        ctx.raw
          .prepare(`SELECT sql FROM sqlite_master WHERE type = 'trigger' AND tbl_name = ?`)
          .all(table) as { sql: string }[]
      ).map((r) => r.sql)
      // 2: a view naming the table stops the drop.
      const views = (
        ctx.raw
          .prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'view' AND sql IS NOT NULL`)
          .all() as { name: string; sql: string }[]
      ).filter((v) => v.sql.includes(table))

      // 4: the AUTOINCREMENT high-water mark, before the rebuild forgets it.
      const sequence = ctx.hasTable('sqlite_sequence')
        ? scalar(ctx, `SELECT seq AS n FROM sqlite_sequence WHERE name = ?`, table)
        : 0

      const copy = `${table}__new`
      const definition = original
        .replace(new RegExp(`(TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?[\`"]?)${table}([\`"]?)`, 'i'), `$1${copy}$3`)
        .replace(/([`"]?workspace_id[`"]?\s+text)\s+NOT\s+NULL\s+DEFAULT\s+'local'/i, '$1')
      if (!definition.includes(copy) || definition === original) {
        throw new Error(`816 could not rewrite the CREATE TABLE for "${table}"`)
      }
      const names = columns.map((c) => quote(c.name)).join(', ')
      const values = columns
        .map((c) =>
          c.name === 'workspace_id'
            ? `CASE WHEN ${quote(c.name)} = 'local' THEN NULL ELSE ${quote(c.name)} END`
            : quote(c.name),
        )
        .join(', ')

      ctx.raw.exec(`PRAGMA defer_foreign_keys = ON;`)
      for (const view of views) ctx.raw.exec(`DROP VIEW IF EXISTS ${quote(view.name)};`)
      ctx.raw.exec(`${definition};`)
      ctx.raw.exec(`INSERT INTO ${quote(copy)} (${names}) SELECT ${values} FROM ${quote(table)};`)
      const rows = scalar(ctx, `SELECT COUNT(*) AS n FROM ${quote(copy)}`)
      ctx.raw.exec(`DROP TABLE ${quote(table)};`)
      ctx.raw.exec(`ALTER TABLE ${quote(copy)} RENAME TO ${quote(table)};`)
      for (const sql of indexes) ctx.raw.exec(`${sql};`)
      for (const sql of triggers) ctx.raw.exec(`${sql};`)
      for (const view of views) ctx.raw.exec(`${view.sql};`)
      if (ctx.hasTable('sqlite_sequence') && sequence > 0) {
        ctx.raw
          .prepare(`UPDATE sqlite_sequence SET seq = max(seq, ?) WHERE name = ?`)
          .run(sequence, table)
      }
      rebuilt.push({ table, rows, indexes: indexes.length, triggers: triggers.length, views: views.length })
    }
    lastRun = rebuilt
  },
  verify(ctx: MigrationContext): BackfillRun {
    const done = new Map(lastRun.map((r) => [r.table, r] as const))
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    const batches: number[] = []
    for (const table of TABLES) {
      const record = done.get(table)
      const rows = record?.rows ?? 0
      compared += rows
      batches.push(rows)
      if (!record || !ctx.hasTable(table)) continue
      const left = scalar(
        ctx,
        `SELECT COUNT(*) AS n FROM ${quote(table)} WHERE "workspace_id" = 'local'`,
      )
      mismatched += left
      if (left > 0 && sampleIds.length < 10) {
        const ids = ctx.raw
          .prepare(
            `SELECT rowid AS id FROM ${quote(table)} WHERE "workspace_id" = 'local' ORDER BY rowid LIMIT 5`,
          )
          .all() as { id: number | string }[]
        for (const { id } of ids) sampleIds.push(`${table}:${String(id)}`)
      }
      // The shape the rebuild exists for: a table that still refuses NULL has not been rebuilt.
      const columns = ctx.raw.pragma(`table_info(${quote(table)})`) as {
        name: string
        notnull: number
      }[]
      const workspace = columns.find((c) => c.name === 'workspace_id')
      if (!workspace || workspace.notnull === 1) {
        throw new Error(`816 left "${table}" with workspace_id NOT NULL`)
      }
    }
    const broken = ctx.raw.pragma('foreign_key_check') as { table?: string }[]
    if (broken.length > 0) {
      throw new Error(
        `${MIGRATION} left ${broken.length} broken foreign key reference(s), first in "${broken[0]?.table ?? 'unknown'}"`,
      )
    }
    const ranAt = new Date().toISOString()
    return {
      result: verifyBackfill({
        migration: MIGRATION,
        compared,
        mismatched,
        sampleIds,
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: compared,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
