import type { MigrationContext } from './runner'

/**
 * The rebuild 816 and 817 both run: one table's `workspace_id` stops being `NOT NULL DEFAULT
 * 'local'` (#8304).
 *
 * 816 holds the same steps inline, because a shipped migration is not edited; this module exists so
 * the second and later tables do not get a second copy of a routine that is easy to get subtly wrong.
 * The five hazards it handles are the ones a SQLite rebuild loses data or leaves a broken schema to:
 *
 * 1. **Triggers and indexes are dropped with the table.** Both are read from `sqlite_master` before
 *    the drop and recreated after the rename, and the counts come back to the caller.
 * 2. **A view naming the table stops the drop**, and SQLite reports it as an error inside the view
 *    rather than at the `DROP` (`error in view live_profiles: no such table: main.exam_profiles` is
 *    what the first rehearsal of 816 produced). Views whose SQL mentions the table are dropped
 *    first and recreated after the rename.
 * 3. **Foreign keys.** A child's FK is stored as the parent's name, so the copy is renamed back into
 *    that name and the child is never touched; `PRAGMA defer_foreign_keys = ON` covers the window.
 *    `PRAGMA foreign_keys` is checked and never changed - it cannot be toggled inside a transaction
 *    and the runner owns the transaction - so a child that would cascade makes this throw and name
 *    itself rather than lose its rows.
 * 4. **`AUTOINCREMENT`** keeps its high-water mark in `sqlite_sequence`, carried across the rename
 *    with `max(seq, ?)` so the next insert cannot reuse an id.
 * 5. **A no-op on a database already through it**: nothing happens unless `workspace_id` is still
 *    `NOT NULL`, which is what makes the step safe to leave in the tree.
 */

export interface Rebuilt {
  readonly table: string
  readonly rows: number
  readonly indexes: number
  readonly triggers: number
  readonly views: number
}

const quote = (identifier: string) => `"${identifier.replace(/"/g, '""')}"`

export function scalar(ctx: MigrationContext, sql: string, ...params: unknown[]): number {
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
export function childrenOf(ctx: MigrationContext, table: string): string[] {
  const children: string[] = []
  for (const name of tableNames(ctx)) {
    const fks = ctx.raw.pragma(`foreign_key_list(${quote(name)})`) as { table?: string }[]
    if (fks.some((fk) => fk.table === table)) children.push(name)
  }
  return children
}

/** True when the table exists and its `workspace_id` still refuses NULL. */
export function needsRebuild(ctx: MigrationContext, table: string): boolean {
  if (!ctx.hasTable(table)) return false
  const columns = ctx.raw.pragma(`table_info(${quote(table)})`) as { name: string; notnull: number }[]
  const workspace = columns.find((c) => c.name === 'workspace_id')
  return Boolean(workspace && workspace.notnull === 1)
}

/** Rebuild one table so `workspace_id` accepts NULL, copying every row with `'local'` rewritten. */
export function rebuildWorkspaceNullable(
  ctx: MigrationContext,
  table: string,
  migration: string,
): Rebuilt | null {
  if (!needsRebuild(ctx, table)) return null

  const foreignKeysOn =
    (ctx.raw.pragma('foreign_keys') as { foreign_keys?: number }[])[0]?.foreign_keys === 1
  if (foreignKeysOn) {
    const children = childrenOf(ctx, table)
    if (children.length > 0) {
      throw new Error(
        `${migration} cannot rebuild "${table}" with PRAGMA foreign_keys ON while ${children.join(', ')} ` +
          `reference it: the drop would cascade. Declare \`foreignKeysOff: true\` on the migration so the ` +
          `runner turns them off around the step - SQLite ignores the pragma inside a transaction.`,
      )
    }
  }

  const columns = ctx.raw.pragma(`table_info(${quote(table)})`) as { name: string; notnull: number }[]
  const original = (
    ctx.raw.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?`).get(table) as
      | { sql?: string }
      | undefined
  )?.sql
  if (!original) throw new Error(`${migration} found no CREATE TABLE for "${table}"`)
  const indexes = (
    ctx.raw
      .prepare(`SELECT sql FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND sql IS NOT NULL`)
      .all(table) as { sql: string }[]
  ).map((r) => r.sql)
  const triggers = (
    ctx.raw.prepare(`SELECT sql FROM sqlite_master WHERE type = 'trigger' AND tbl_name = ?`).all(table) as {
      sql: string
    }[]
  ).map((r) => r.sql)
  const views = (
    ctx.raw
      .prepare(`SELECT name, sql FROM sqlite_master WHERE type = 'view' AND sql IS NOT NULL`)
      .all() as { name: string; sql: string }[]
  ).filter((v) => v.sql.includes(table))
  const sequence = ctx.hasTable('sqlite_sequence')
    ? scalar(ctx, `SELECT seq AS n FROM sqlite_sequence WHERE name = ?`, table)
    : 0

  const copy = `${table}__new`
  const definition = original
    .replace(new RegExp(`(TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?[\`"]?)${table}([\`"]?)`, 'i'), `$1${copy}$3`)
    .replace(/([`"]?workspace_id[`"]?\s+text)\s+NOT\s+NULL\s+DEFAULT\s+'local'/i, '$1')
  if (!definition.includes(copy) || definition === original) {
    throw new Error(`${migration} could not rewrite the CREATE TABLE for "${table}"`)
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
    ctx.raw.prepare(`UPDATE sqlite_sequence SET seq = max(seq, ?) WHERE name = ?`).run(sequence, table)
  }
  return { table, rows, indexes: indexes.length, triggers: triggers.length, views: views.length }
}

/** The check both migrations run: no `'local'` left, and no table still refusing NULL. */
export function assertRebuilt(ctx: MigrationContext, tables: readonly string[], migration: string): {
  compared: number
  mismatched: number
  sampleIds: string[]
  batches: number[]
} {
  let compared = 0
  let mismatched = 0
  const sampleIds: string[] = []
  const batches: number[] = []
  for (const table of tables) {
    if (!ctx.hasTable(table)) {
      batches.push(0)
      continue
    }
    const rows = scalar(ctx, `SELECT COUNT(*) AS n FROM ${quote(table)}`)
    const left = scalar(ctx, `SELECT COUNT(*) AS n FROM ${quote(table)} WHERE "workspace_id" = 'local'`)
    compared += rows
    mismatched += left
    batches.push(rows)
    if (left > 0 && sampleIds.length < 10) {
      const ids = ctx.raw
        .prepare(`SELECT rowid AS id FROM ${quote(table)} WHERE "workspace_id" = 'local' ORDER BY rowid LIMIT 5`)
        .all() as { id: number | string }[]
      for (const { id } of ids) sampleIds.push(`${table}:${String(id)}`)
    }
    if (needsRebuild(ctx, table)) throw new Error(`${migration} left "${table}" with workspace_id NOT NULL`)
  }
  return { compared, mismatched, sampleIds, batches }
}
