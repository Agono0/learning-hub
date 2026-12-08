#!/usr/bin/env tsx
/**
 * Build the database twice and diff it: once the way production opens it, once the way
 * `drizzle-kit push` builds it. Every difference is a table or a column this file names.
 *
 * ## Why this exists
 *
 * Production opens a database through `getRawDb()`: the runtime DDL rendered from `schema.ts`,
 * then every migration in `packages/db/src/migrations`, then the indexes again. A development box
 * that ran `db:push:drizzle` has only the first and third of those, so the two boxes hold different
 * databases, and a `drizzle-kit push` against a production-shaped database drops every index the
 * migrations create and the schema does not declare. #6964 is the measurement: 48 tables disagreed
 * on their indexes and `reading_positions` disagreed on six columns.
 *
 * `check:schema-ddl` cannot see this. It compares `schema.ts` with a snapshot of `schema.ts`, so it
 * is a guard against a silent schema edit, not against the migrations and the schema describing two
 * different databases. This check is the pair: it builds both and compares them.
 *
 * ## What it builds
 *
 * - **migrated** — a temp file opened through the package (`getRawDb()`), which is exactly what
 *   production opens: `ensureSchemaTables` from `schema.ts`, `runMigrations(MIGRATIONS)`,
 *   `ensureSchemaIndexes`, the cascade-foreign-key rebuild and the views. The migration list alone
 *   cannot build a database from nothing: migration 157 assumes `courses` exists, because on the
 *   production path `schema.ts` has already created it.
 * - **pushed** — a temp file built by `drizzle-kit push --force` from `packages/db/src/schema.ts`,
 *   which is the other way a box gets a schema.
 *
 * Both are deleted on exit; `--keep` leaves them and prints where.
 *
 * ## What it compares, and what it deliberately cannot
 *
 * Compared, table by table: the table set, every column (`pragma table_info`: name, declared type,
 * NOT NULL, default, primary key position), every index (`pragma index_list` + `index_info`: the
 * column list, uniqueness and whether it is partial) and every foreign key (`pragma foreign_key_list`).
 *
 * Not compared, because drizzle cannot express them and `drizzle-kit push` therefore never creates
 * them: FTS5 virtual tables and their shadow tables (`fts_*`), views, and triggers. Two tables the
 * runtime creates and the schema does not declare are also excluded — `migration_verifications` and
 * `schema_ensure_stamp` — because they are the runner's own bookkeeping, not schema. The counts of
 * everything excluded are printed on success, so the exclusion is visible rather than silent.
 *
 * Indexes are compared by shape, not by name. SQLite names an inline `UNIQUE` constraint itself
 * (`sqlite_autoindex_<table>_<n>`) and a schema cannot choose that name, so a unique index that the
 * migration declared inline and the schema declares as a named `uniqueIndex` is the same index in
 * the same place. Comparing names would fail on thirteen of those forever; comparing shape catches
 * the difference that matters, which is an index one side has and the other does not.
 *
 * Usage:
 *   tsx scripts/check-schema-drift.ts            compare, print every difference, exit 1 on one
 *   tsx scripts/check-schema-drift.ts --keep     leave both databases and print their paths
 *
 * Exit: 0 the two builds agree, 1 they disagree (each difference printed), 2 could not run.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { getRawDb } from '../packages/db/src/client'
import '../packages/db/src/migrations'

/** Tables the runtime creates and `schema.ts` does not declare. Bookkeeping, not schema. */
const RUNTIME_ONLY_TABLES = new Set(['migration_verifications', 'schema_ensure_stamp'])

/** Drizzle models none of these, so `push` never creates them and their absence is not drift. */
const NOT_MODELLED = (table: string) => table.startsWith('fts_') || RUNTIME_ONLY_TABLES.has(table)

interface ColumnShape {
  name: string
  type: string
  notNull: boolean
  defaultValue: string | null
  primaryKey: number
}

interface IndexShape {
  /** `unique (a, b)`, or `(a, b) where …` for a partial index: the shape, not the name. */
  shape: string
  name: string
}

interface TableShape {
  columns: ColumnShape[]
  indexes: IndexShape[]
  foreignKeys: string[]
}

interface Excluded {
  ftsTables: number
  views: number
  triggers: number
  bookkeeping: number
}

function readShape(path: string): { tables: Map<string, TableShape>; excluded: Excluded } {
  const db = new Database(path, { readonly: true })
  const excluded: Excluded = { ftsTables: 0, views: 0, triggers: 0, bookkeeping: 0 }
  const rows = db
    .prepare("SELECT type, name, tbl_name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'")
    .all() as { type: string; name: string; tbl_name: string }[]
  for (const row of rows) {
    if (row.type === 'view') excluded.views += 1
    else if (row.type === 'trigger') excluded.triggers += 1
    else if (row.type === 'table' && row.name.startsWith('fts_')) excluded.ftsTables += 1
    else if (row.type === 'table' && RUNTIME_ONLY_TABLES.has(row.name)) excluded.bookkeeping += 1
  }

  const tables = new Map<string, TableShape>()
  for (const row of rows) {
    if (row.type !== 'table' || NOT_MODELLED(row.name)) continue
    const columns = (db.pragma(`table_info("${row.name}")`) as Record<string, unknown>[]).map(
      (c) => ({
        name: String(c.name),
        type: String(c.type ?? ''),
        notNull: Number(c.notnull) === 1,
        defaultValue: c.dflt_value === null ? null : String(c.dflt_value),
        primaryKey: Number(c.pk),
      }),
    )
    const indexes = (db.pragma(`index_list("${row.name}")`) as Record<string, unknown>[]).map(
      (ix) => {
        const columnsOf = (db.pragma(`index_info("${ix.name}")`) as Record<string, unknown>[]).map(
          (c) => String(c.name),
        )
        const unique = Number(ix.unique) === 1
        const partial = Number(ix.partial) === 1
        const where = partial ? partialPredicate(db, String(ix.name)) : ''
        return {
          shape: `${unique ? 'unique ' : ''}(${columnsOf.join(', ')})${where ? ` where ${where}` : ''}`,
          name: String(ix.name),
        }
      },
    )
    const foreignKeys = (db.pragma(`foreign_key_list("${row.name}")`) as Record<string, unknown>[])
      .map(
        (f) => `${f.from} -> ${f.table}.${f.to} on delete ${f.on_delete} on update ${f.on_update}`,
      )
      .sort()
    tables.set(row.name, { columns, indexes, foreignKeys })
  }
  db.close()
  return { tables, excluded }
}

/** The WHERE clause of a partial index, from the DDL SQLite stored. Empty when there is none. */
function partialPredicate(db: InstanceType<typeof Database>, name: string): string {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?")
    .get(name) as { sql: string | null } | undefined
  const sql = row?.sql ?? ''
  const at = sql.toLowerCase().indexOf(' where ')
  return at === -1 ? '' : normalizePredicate(sql.slice(at + ' where '.length))
}

/**
 * One predicate, however it was written. SQLite stores the DDL it was given, so the same WHERE
 * clause arrives quoted from a migration (`"deleted_at" IS NULL`) and bare from `drizzle-kit`
 * (`deleted_at is null`), and `drizzle-kit` qualifies the column with its table. Those are not
 * differences in what the index covers.
 */
function normalizePredicate(predicate: string): string {
  return predicate
    .replace(/"/g, '')
    .replace(/\b[a-z_][a-z0-9_]*\.(?=[a-z_])/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** How many indexes of each shape a table has, so a duplicate on one side is a difference too. */
function countShapes(indexes: IndexShape[]): Map<string, string[]> {
  const out = new Map<string, string[]>()
  for (const index of indexes) {
    const names = out.get(index.shape) ?? []
    names.push(index.name)
    out.set(index.shape, names)
  }
  return out
}

function compare(migrated: Map<string, TableShape>, pushed: Map<string, TableShape>): string[] {
  const differences: string[] = []
  for (const table of [...migrated.keys()].sort()) {
    if (!pushed.has(table)) {
      differences.push(`${table}: only in the migrated database`)
      continue
    }
    const a = migrated.get(table)!
    const b = pushed.get(table)!
    const pushedColumns = new Map(b.columns.map((c) => [c.name, c]))
    for (const column of a.columns) {
      const other = pushedColumns.get(column.name)
      if (!other) {
        differences.push(`${table}.${column.name}: only in the migrated database (${column.type})`)
        continue
      }
      const changes: string[] = []
      if (column.type !== other.type) changes.push(`type ${column.type} vs ${other.type}`)
      if (column.notNull !== other.notNull)
        changes.push(`not null ${column.notNull} vs ${other.notNull}`)
      if (column.defaultValue !== other.defaultValue)
        changes.push(`default ${column.defaultValue} vs ${other.defaultValue}`)
      if (column.primaryKey !== other.primaryKey)
        changes.push(`primary key ${column.primaryKey} vs ${other.primaryKey}`)
      if (changes.length > 0) differences.push(`${table}.${column.name}: ${changes.join(', ')}`)
    }
    const migratedNames = new Set(a.columns.map((c) => c.name))
    for (const column of b.columns) {
      if (!migratedNames.has(column.name))
        differences.push(`${table}.${column.name}: only in the pushed database (${column.type})`)
    }

    const migratedShapes = countShapes(a.indexes)
    const pushedShapes = countShapes(b.indexes)
    for (const [shape, names] of migratedShapes) {
      const other = pushedShapes.get(shape) ?? []
      if (other.length < names.length) {
        differences.push(`${table}.${names[0]}: only in the migrated database: ${shape}`)
      }
    }
    for (const [shape, names] of pushedShapes) {
      const other = migratedShapes.get(shape) ?? []
      if (other.length < names.length) {
        differences.push(`${table}.${names[0]}: only in the pushed database: ${shape}`)
      }
    }

    const migratedFks = new Set(a.foreignKeys)
    const pushedFks = new Set(b.foreignKeys)
    for (const fk of migratedFks) {
      if (!pushedFks.has(fk))
        differences.push(`${table}: foreign key only in the migrated database: ${fk}`)
    }
    for (const fk of pushedFks) {
      if (!migratedFks.has(fk))
        differences.push(`${table}: foreign key only in the pushed database: ${fk}`)
    }
  }
  for (const table of [...pushed.keys()].sort()) {
    if (!migrated.has(table)) differences.push(`${table}: only in the pushed database`)
  }
  return differences
}

/** The drizzle-kit entry point, resolved the way the repository installs it. */
function drizzleKitBin(): string {
  const bin = join(process.cwd(), 'node_modules', '.bin', 'drizzle-kit')
  if (existsSync(bin)) return bin
  const nested = join(process.cwd(), 'packages', 'db', 'node_modules', '.bin', 'drizzle-kit')
  return nested
}

function main(argv: string[]): number {
  const keep = argv.includes('--keep')
  const dir = mkdtempSync(join(tmpdir(), 'schema-drift-'))
  const migratedPath = join(dir, 'migrated.db')
  const pushedPath = join(dir, 'pushed.db')

  const finish = (code: number): number => {
    if (keep) console.error(`schema drift: kept ${migratedPath} and ${pushedPath}`)
    else rmSync(dir, { recursive: true, force: true })
    return code
  }

  // The migrated side: the production open path, on a file nobody else has.
  // Set before the client opens: `getRawDb()` resolves the path at open time, and importing the
  // client has no side effects.
  process.env.LEARNING_HUB_DB = migratedPath
  try {
    getRawDb()
  } catch (err) {
    console.error(`schema drift: could not build the migrated database: ${(err as Error).message}`)
    return finish(2)
  }

  const bin = drizzleKitBin()
  if (!existsSync(bin)) {
    console.error(
      'schema drift: could not run: drizzle-kit is not installed (node_modules/.bin/drizzle-kit is missing)',
    )
    return finish(2)
  }
  const pushed = spawnSync(
    bin,
    [
      'push',
      '--force',
      '--dialect',
      'sqlite',
      '--schema',
      join('packages', 'db', 'src', 'schema.ts'),
      '--url',
      pushedPath,
    ],
    { cwd: process.cwd(), encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } },
  )
  if (pushed.status !== 0) {
    console.error('schema drift: could not run: drizzle-kit push failed')
    console.error((pushed.stdout ?? '') + (pushed.stderr ?? ''))
    return finish(2)
  }
  if (!existsSync(pushedPath)) {
    console.error('schema drift: could not run: drizzle-kit push wrote no database')
    return finish(2)
  }

  const migrated = readShape(migratedPath)
  const pushedShape = readShape(pushedPath)
  const differences = compare(migrated.tables, pushedShape.tables)
  if (differences.length > 0) {
    for (const line of differences) console.error(`  ${line}`)
    console.error(
      `schema drift: ${differences.length} difference${differences.length === 1 ? '' : 's'} between the database the migrations build and the one drizzle-kit push builds, starting at ${differences[0].split(':')[0]}`,
    )
    return finish(1)
  }

  const e = migrated.excluded
  console.log(
    `schema drift: ${migrated.tables.size} tables, their columns, indexes and foreign keys agree ` +
      `(not compared, because drizzle cannot express them: ${e.ftsTables} fts_* tables, ` +
      `${e.views} views, ${e.triggers} triggers, ${e.bookkeeping} runtime bookkeeping tables)`,
  )
  return finish(0)
}

process.exitCode = main(process.argv.slice(2))
