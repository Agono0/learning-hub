/**
 * Runtime DDL generated from `schema.ts` — so BOTH drivers create any
 * missing table on open, without `drizzle-kit push` (a Node CLI that cannot
 * run in the native apps' webview, and that users forget after updating).
 *
 * CREATE TABLE/INDEX statements are regenerated from the drizzle schema via
 * drizzle-orm's `getTableConfig` (the same source drizzle-kit uses), so the
 * DDL can never drift from `schema.ts`. Everything is `IF NOT EXISTS`:
 * a no-op on an up-to-date database.
 *
 * Tables and indexes are applied separately (see ensureSchema in ./index):
 * tables → migrations (add missing columns) → indexes, because a new index may
 * reference a column that only a migration adds to an existing table.
 *
 * DDL parity with drizzle-kit push (verified against data/learning-hub.db):
 * - type map: Integer/Boolean → integer, Real → real, Blob → blob, else text
 * - boolean defaults render as true/false literals (SQLite ≥3.23)
 * - JSON-mode text defaults render as their JSON string ('[]', '{}')
 * - inline .references() surface through getTableConfig().foreignKeys with
 *   their onDelete/onUpdate actions
 */
import { getTableName, is, SQL, Table } from 'drizzle-orm'
import { getTableConfig, SQLiteSyncDialect } from 'drizzle-orm/sqlite-core'
import * as schemaModule from './schema'

/** Anything with exec() — the RawSqliteHandle surface both drivers have. */
interface ExecOnly {
  exec(sql: string): void
}

/** Runtime column shape (drizzle 0.45 does not type autoIncrement). */
interface ColumnLike {
  name: string
  columnType: string
  primary: boolean
  notNull: boolean
  default: unknown
  isUnique: boolean
  uniqueType?: string
  autoIncrement?: boolean
}

/** Runtime table config shape (a subset of drizzle's TableConfig). */
interface TableConfigLike {
  name: string
  columns: ColumnLike[]
  primaryKeys?: { name?: string; columns: ColumnLike[] }[]
  uniqueConstraints?: { name?: string; columns: ColumnLike[] }[]
  foreignKeys: {
    reference(): { columns: ColumnLike[]; foreignTable: unknown; foreignColumns: ColumnLike[] }
    onUpdate?: string
    onDelete?: string
  }[]
  indexes: {
    config: { name?: string; columns: ColumnLike[]; unique?: boolean; where?: SQL }
  }[]
}

/** drizzle columnType → SQLite storage class (matches drizzle-kit push). */
function sqlType(columnType: string): string {
  if (columnType.includes('Integer') || columnType.includes('Boolean')) return 'integer'
  if (columnType.includes('Real')) return 'real'
  if (columnType.includes('Blob')) return 'blob'
  return 'text'
}

/** Render a column .default() value the way drizzle-kit push would. */
function defaultLiteral(value: unknown): string {
  if (value === null) return 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number' || typeof value === 'bigint') return String(value)
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return `'${text.replace(/'/g, "''")}'`
}

/** Quote an identifier the drizzle-kit way (backticks). */
function q(name: string): string {
  return `\`${name.replace(/`/g, '``')}\``
}

function tableConfig(table: Table): TableConfigLike {
  return getTableConfig(table) as unknown as TableConfigLike
}

/** Column definitions for CREATE TABLE (one line each, constraint suffixes). */
function columnSpecs(cfg: TableConfigLike): string[] {
  return cfg.columns.map((col) => {
    const parts = [q(col.name), sqlType(col.columnType)]
    if (col.primary) {
      // INTEGER PRIMARY KEY is the rowid alias; AUTOINCREMENT exactly when the
      // column declares it (drizzle-kit's rule).
      parts.push('PRIMARY KEY')
      if (col.autoIncrement) parts.push('AUTOINCREMENT')
    }
    if (col.isUnique) parts.push('UNIQUE')
    if (col.notNull) parts.push('NOT NULL')
    if (col.default !== undefined) parts.push(`DEFAULT ${defaultLiteral(col.default)}`)
    return parts.join(' ')
  })
}

/** One CREATE TABLE per drizzle table (with FK + composite-PK constraints). */
function createTableSql(table: Table): string {
  const cfg = tableConfig(table)
  const constraints: string[] = []

  for (const pk of cfg.primaryKeys ?? []) {
    const cols = pk.columns.map((c) => q(c.name)).join(', ')
    constraints.push(`PRIMARY KEY (${cols})`)
  }
  for (const unique of cfg.uniqueConstraints ?? []) {
    const cols = unique.columns.map((c) => q(c.name)).join(', ')
    constraints.push(`CONSTRAINT ${q(unique.name ?? `${cfg.name}_unique`)} UNIQUE (${cols})`)
  }
  for (const fk of cfg.foreignKeys) {
    const ref = fk.reference()
    const local = ref.columns.map((c) => q(c.name)).join(', ')
    const foreignTable = getTableName(ref.foreignTable as Table)
    const foreign = ref.foreignColumns.map((c) => q(c.name)).join(', ')
    const onUpdate = fk.onUpdate ? ` ON UPDATE ${fk.onUpdate}` : ''
    const onDelete = fk.onDelete ? ` ON DELETE ${fk.onDelete}` : ''
    constraints.push(
      `FOREIGN KEY (${local}) REFERENCES ${q(foreignTable)}(${foreign})${onUpdate}${onDelete}`,
    )
  }

  const body = [...columnSpecs(cfg), ...constraints].join(',\n  ')
  return `CREATE TABLE IF NOT EXISTS ${q(cfg.name)} (\n  ${body}\n)`
}

const dialect = new SQLiteSyncDialect()

/**
 * A partial index's WHERE, rendered from the drizzle index config. Without this the
 * statement comes out as a FULL index and the migration's partial CREATE no-ops
 * (the saved-searches name-key bug). Parameterized predicates are refused loudly:
 * exec() takes plain SQL, so silently dropping them would recreate the same bug.
 */
function indexWhereSql(where: SQL | undefined): string {
  if (!where) return ''
  const rendered = dialect.sqlToQuery(where)
  if (rendered.params.length > 0)
    throw new Error(`createIndexSql: parameterized index WHERE is unsupported: ${rendered.sql}`)
  return ` WHERE ${rendered.sql}`
}

/** One CREATE INDEX per drizzle index definition (unique flag and WHERE preserved). */
export function createIndexSql(table: Table): string[] {
  const cfg = tableConfig(table)
  return cfg.indexes.map((ix) => {
    const name = ix.config.name ?? `${cfg.name}_idx`
    const cols = ix.config.columns.map((c) => q(c.name)).join(', ')
    const unique = ix.config.unique ? 'UNIQUE ' : ''
    return `CREATE ${unique}INDEX IF NOT EXISTS ${q(name)} ON ${q(cfg.name)} (${cols})${indexWhereSql(ix.config.where)}`
  })
}

/**
 * The drizzle tables exported by @learning-hub/db (nothing else), sorted by SQL
 * table name.
 *
 * The sort is deliberate. `Object.values` on the schema namespace follows the
 * module layout (whichever module was evaluated first), not the database, so a
 * schema split across files would otherwise emit CREATE TABLE in a different
 * order than the single-file version did. Order carries no meaning here: every
 * statement is `IF NOT EXISTS`, indexes are applied after tables, and SQLite
 * accepts a foreign key that names a table created later. Pinning the order to
 * the table name keeps the generated DDL identical however `schema.ts` is
 * organised, and `tests/schema-ddl-snapshot.test.ts` locks it.
 */
function schemaTables(): Table[] {
  const tables: Table[] = []
  // The namespace is read as `unknown`, not as its own type. `Object.values(schemaModule)` typed the
  // loop over every exported table with its own columns, which instantiates the full drizzle generic
  // once per table: that single expression was measured at 428 MB of typecheck peak, on a box whose
  // whole ceiling is 1993 MB. `is()` narrows each value at runtime anyway, so nothing is lost.
  for (const value of Object.values(schemaModule as Record<string, unknown>)) {
    if (typeof value === 'object' && value !== null && is(value, Table)) {
      tables.push(value as unknown as Table)
    }
  }
  return tables.sort((a, b) => {
    const an = getTableName(a)
    const bn = getTableName(b)
    return an < bn ? -1 : an > bn ? 1 : 0
  })
}

/** CREATE TABLE IF NOT EXISTS for every schema table. */
export function schemaTableSql(): string[] {
  return schemaTables().map(createTableSql)
}

/** CREATE [UNIQUE] INDEX IF NOT EXISTS for every schema index. */
export function schemaIndexSql(): string[] {
  return schemaTables().flatMap(createIndexSql)
}

/** Anything with prepare().all() - the read half of the RawSqliteHandle surface. */
interface QueryOnly {
  prepare(sql: string): { all(): unknown[] }
}

/**
 * The DDL a migrated database holds that `schema.ts` cannot express: the views, the triggers and
 * the FTS5 virtual table declarations. They are written by the migrations and by `ensureViews`, not
 * by the drizzle schema, so nothing rendered from `schema.ts` can see them, and `drizzle-kit push`
 * cannot create them - it cannot even read a database that has them ("Could not process view").
 * Rendering them from a migrated database is what lets the snapshot carry them, so a migration that
 * adds a guard trigger or a view shows up as a fixture diff in the pull request that adds it.
 *
 * The shadow tables FTS5 generates (`*_data`, `*_idx`, `*_content`, `*_docsize`, `*_config`) are not
 * listed separately: they follow from the virtual table declaration and are not written by hand.
 */
export interface UnmodelledDdl {
  views: string[]
  triggers: string[]
  virtualTables: string[]
}

export function unmodelledSchemaSql(raw: QueryOnly): UnmodelledDdl {
  const rows = raw
    .prepare(
      `SELECT type, sql FROM sqlite_master
        WHERE sql IS NOT NULL
          AND (type IN ('view', 'trigger') OR (type = 'table' AND sql LIKE 'CREATE VIRTUAL TABLE%'))
        ORDER BY type, name`,
    )
    .all() as { type: string; sql: string }[]
  const out: UnmodelledDdl = { views: [], triggers: [], virtualTables: [] }
  for (const row of rows) {
    if (row.type === 'view') out.views.push(normalizeDdl(row.sql))
    else if (row.type === 'trigger') out.triggers.push(normalizeDdl(row.sql))
    else out.virtualTables.push(normalizeDdl(row.sql))
  }
  return out
}

/** One statement, one line: whitespace collapsed, a trailing semicolon dropped. SQLite stores the
 * DDL text it was handed, so without this a reflowed migration body would read as a change. */
function normalizeDdl(sql: string): string {
  return sql.replace(/\s+/g, ' ').replace(/;\s*$/, '').trim()
}

/** The whole snapshot: what `schema.ts` renders, then what only a migrated database has. */
export function renderSchemaDdlSnapshot(raw: QueryOnly): {
  body: string
  counts: {
    tables: number
    indexes: number
    views: number
    triggers: number
    virtualTables: number
  }
} {
  const tables = schemaTableSql()
  const indexes = schemaIndexSql()
  const unmodelled = unmodelledSchemaSql(raw)
  const counts = {
    tables: tables.length,
    indexes: indexes.length,
    views: unmodelled.views.length,
    triggers: unmodelled.triggers.length,
    virtualTables: unmodelled.virtualTables.length,
  }
  const body = [
    `-- schema-ddl snapshot: ${counts.tables} CREATE TABLE, ${counts.indexes} CREATE INDEX, ` +
      `${counts.views} CREATE VIEW, ${counts.triggers} CREATE TRIGGER, ` +
      `${counts.virtualTables} CREATE VIRTUAL TABLE`,
    ...tables.map((sql) => sql + ';'),
    ...indexes.map((sql) => sql + ';'),
    ...unmodelled.views.map((sql) => sql + ';'),
    ...unmodelled.triggers.map((sql) => sql + ';'),
    ...unmodelled.virtualTables.map((sql) => sql + ';'),
    '',
  ].join('\n')
  return { body, counts }
}

/** Create any missing table (idempotent). Returns statements executed. */
export function ensureSchemaTables(raw: ExecOnly): number {
  const statements = schemaTableSql()
  for (const sql of statements) raw.exec(sql)
  return statements.length
}

/** Create any missing index (idempotent). Run AFTER migrations. */
export function ensureSchemaIndexes(raw: ExecOnly): number {
  const statements = schemaIndexSql()
  for (const sql of statements) raw.exec(sql)
  return statements.length
}

/**
 * A cheap fingerprint of the shape this build expects, used to skip the whole
 * ensure pass on a database that already has it.
 *
 * Why a fingerprint and not "just run it, it is IF NOT EXISTS": on the native
 * apps every open runs `ensureSchemaTables` (which renders DDL for ~400 tables
 * through drizzle's `getTableConfig`) and then executes ~700 `CREATE ... IF NOT
 * EXISTS` statements through sqlite-wasm on OPFS. Measured in the shipped
 * webview bundle: 500 ms on an idle desktop, and it grows on a phone. None of
 * that work can change anything on a database that is already current, so the
 * pass is skipped when the fingerprint matches what the database recorded.
 *
 * What it covers, and what it does not: table NAMES and the applied-migration
 * set (count + highest id + the set size). A new table changes it. A column
 * change changes it through the migration that ships with it, which is the
 * repository's stated rule for changing the database (AGENTS.md). A column
 * added to `schema.ts` with no migration would NOT change the fingerprint —
 * that was already broken on existing databases before this gate, because the
 * runtime DDL only ever creates missing tables, never columns.
 *
 * Cost: one walk over the schema module's exports and a string hash, well under
 * a millisecond, against ~700 statements it replaces.
 */
export function schemaShapeStamp(
  appliedMigrationIds: readonly number[],
  viewsVersion: number,
): string {
  const names = schemaTables()
    .map((t) => getTableName(t))
    .sort()
  const highest = appliedMigrationIds.length ? Math.max(...appliedMigrationIds) : 0
  const material = `${names.join(',')}|${names.length}|${appliedMigrationIds.length}|${highest}|${viewsVersion}`
  // FNV-1a, 32-bit: short, stable across runs, and no dependency.
  let hash = 0x811c9dc5
  for (let i = 0; i < material.length; i++) {
    hash ^= material.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `${names.length}-${appliedMigrationIds.length}-${highest}-${hash.toString(16)}`
}
