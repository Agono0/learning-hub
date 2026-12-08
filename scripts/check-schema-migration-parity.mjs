#!/usr/bin/env node
/**
 * Static comparison of the nullability `packages/db/src/schema/*.ts` declares against the nullability
 * the migrations give the same column through `ALTER TABLE ... ADD COLUMN`.
 *
 * ## The class this exists for
 *
 * Two databases, two shapes, and no gate sees it. A fresh install creates every table from the
 * schema, so a column is as nullable as its chain says. An install that predates the column gets it
 * from the migration's `ADD COLUMN`, so the column is as nullable as that statement says. When the
 * two disagree, the same column is `NOT NULL` on one database and nullable on the other, and neither
 * `check:schema-drift` nor `check:schema-ddl` can see it: both build both of their databases from
 * `schema.ts`, so the schema's answer is the only answer either of them ever reads.
 *
 * ## Why only ADD COLUMN, and not the migrations' CREATE TABLE blocks
 *
 * Production opens a database in `packages/db/src/client.ts:291-295`: `ensureSchemaTables()` creates
 * every table the schema declares, then `migrationRegistry().apply` runs, then `ensureSchemaIndexes`.
 * The schema runs first, so a migration's `CREATE TABLE IF NOT EXISTS` is a no-op on every database
 * production ever opens - its column list is not the shape anyone has. A `CREATE TABLE` in a
 * migration can therefore only ever be dead text here, and comparing against it produces findings
 * about a database that does not exist. The first draft of this check did exactly that and reported
 * 44 disagreements, then 5 after a parser fix; both numbers were its own noise. `reading_positions`
 * is the case: migration 388 writes a document-shaped table with `document_id NOT NULL`, which never
 * applies because the schema has already created it, and the file that would have created it first
 * (`reading-book.ts`) registers `id: 0` and is not in `MIGRATIONS`, so it never runs either.
 *
 * What does reach an existing database is `ADD COLUMN`: the table exists without the column, and the
 * migration is the only thing that adds it. That is the one migration statement this check compares.
 *
 * ## What it deliberately cannot see
 *
 * It is a text comparison, not a build. Out of its reach, by construction:
 * - a table rebuilt by a later migration (`CREATE TABLE x_new`, copy, rename: `course_exam_attempts_rebuilt`
 *   and `scenes_new` in the migrations today), where the final shape is assembled at runtime;
 * - a column renamed by a later migration;
 * - a `NOT NULL` applied through anything other than `ADD COLUMN` (a rebuild, a `PRAGMA` dance);
 * - a column whose chain is assembled from a variable rather than written out, and a chain it cannot
 *   read to its end (it reads to the comma that ends the column at bracket depth zero, counting
 *   `<`/`>` so type arguments such as `.$type<Record<string, unknown>>()` do not cut it short);
 * - whether the column's `DEFAULT` agrees, which this compares not at all.
 *
 * ## Report first, baseline second
 *
 * `--write-baseline` records the current findings in `scripts/schema-migration-parity-baseline.json`.
 * The check exits 1 only on a name that is not in that baseline, so an inherited set never blocks a
 * landing; `--list` prints everything it found, inherited included.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASELINE = join(root, 'scripts', 'schema-migration-parity-baseline.json')
const args = new Set(process.argv.slice(2))

function files(dir, ext = '.ts') {
  return readdirSync(join(root, dir))
    .filter((f) => f.endsWith(ext))
    .map((f) => join(root, dir, f))
}

/** The chain that defines a column: from its field name to the comma that ends it at depth zero. */
function chainAt(body, start) {
  let depth = 0
  let i = start
  while (i < body.length) {
    const ch = body[i]
    if (ch === "'" || ch === '"' || ch === '`') {
      // a string literal is not code: a comma or a bracket inside one does not move the depth
      const quote = ch
      i++
      while (i < body.length && body[i] !== quote) i += body[i] === '\\' ? 2 : 1
    } else if (ch === '(' || ch === '[' || ch === '{' || ch === '<') depth++
    else if (ch === ')' || ch === ']' || ch === '}' || ch === '>') depth--
    else if (ch === ',' && depth === 0) break
    i++
  }
  return body.slice(start, i)
}

/** Every column the schema declares, as `table.column` -> { notNull, primaryKey, at }. */
function schemaColumns() {
  const columns = new Map()
  const tables = new Set()
  for (const file of files('packages/db/src/schema')) {
    const text = readFileSync(file, 'utf8')
    for (const m of text.matchAll(/(?:sqliteTable|table)\(\s*'([^']+)',\s*\{/g)) {
      const table = m[1]
      tables.add(table)
      const start = m.index + m[0].length
      let depth = 1
      let i = start
      while (i < text.length && depth > 0) {
        if (text[i] === '{') depth++
        else if (text[i] === '}') depth--
        i++
      }
      const body = text.slice(start, i - 1)
      for (const c of body.matchAll(/(\w+):\s*\w+\(\s*'([^']+)'/g)) {
        const chain = chainAt(body, c.index)
        columns.set(`${table}.${c[2]}`, {
          notNull: /\.notNull\(\)/.test(chain),
          primaryKey: /\.primaryKey\(\)/.test(chain),
          at: `${file.slice(root.length + 1)}:${text.slice(0, start + c.index).split('\n').length}`,
        })
      }
    }
  }
  return { columns, tables }
}

/** Every `ALTER TABLE ... ADD COLUMN` in the migrations, as `table.column` -> { notNull, at }. */
function addedColumns() {
  const added = new Map()
  for (const file of files('packages/db/src/migrations')) {
    const text = readFileSync(file, 'utf8')
    for (const m of text.matchAll(/ALTER TABLE\s+"?(\w+)"?\s+ADD COLUMN\s+"?(\w+)"?([^;`]*)/g)) {
      const key = `${m[1]}.${m[2]}`
      if (added.has(key)) continue // the first statement is the one an upgrade runs
      added.set(key, {
        notNull: /NOT NULL/i.test(m[3]),
        at: `${file.slice(root.length + 1)}:${text.slice(0, m.index).split('\n').length}`,
      })
    }
  }
  return added
}

const schema = schemaColumns()
const added = addedColumns()
const findings = []
let agree = 0
let notNullAdded = 0
let noSchemaColumn = []

for (const [name, migration] of added) {
  if (migration.notNull) notNullAdded++
  const declared = schema.columns.get(name)
  if (!declared) {
    // a migration adds a column the schema does not declare: a different class (a dropped column, or
    // a table whose shape only the migrations hold), named here rather than counted as a disagreement
    noSchemaColumn.push(`${name} (${migration.at})`)
    continue
  }
  if (declared.primaryKey) continue // a primary key is NOT NULL in SQLite whatever the chain says
  if (declared.notNull === migration.notNull) {
    agree++
    continue
  }
  findings.push({
    name,
    detail: migration.notNull
      ? `the schema declares it nullable (${declared.at}); ADD COLUMN in ${migration.at} says NOT NULL, so an upgraded database has it NOT NULL and a fresh one does not`
      : `the schema declares it NOT NULL (${declared.at}); ADD COLUMN in ${migration.at} is nullable, so an upgraded database has it nullable and a fresh one does not`,
  })
}

const baseline = existsSync(BASELINE)
  ? new Set(JSON.parse(readFileSync(BASELINE, 'utf8')).entries)
  : new Set()

if (args.has('--write-baseline')) {
  writeFileSync(
    BASELINE,
    JSON.stringify(
      {
        note: 'Inherited schema/migration nullability disagreements, from ALTER TABLE ... ADD COLUMN only. A ceiling, not a pass: entries may only be removed.',
        entries: findings.map((f) => f.name).sort(),
      },
      null,
      2,
    ) + '\n',
  )
  console.log(
    `schema-migration parity: ${findings.length} finding(s) recorded in scripts/schema-migration-parity-baseline.json`,
  )
  process.exit(0)
}

const fresh = findings.filter((f) => !baseline.has(f.name))
const gone = [...baseline].filter((n) => !findings.some((f) => f.name === n))
const shown = args.has('--list') ? findings : fresh
for (const f of shown.slice(0, 40)) {
  console.log(`  ${baseline.has(f.name) ? 'inherited' : 'NEW'} ${f.name}: ${f.detail}`)
}
for (const name of noSchemaColumn.slice(0, 10)) {
  console.log(`  note: a migration adds ${name}, which the schema does not declare`)
}
console.log(
  `schema-migration parity: ${schema.tables.size} table(s) declared in the schema, ${added.size} column(s) added by ALTER TABLE ADD COLUMN (${notNullAdded} of them NOT NULL), ${agree} agreeing, ${findings.length} nullability disagreement(s), ${findings.length - fresh.length} inherited, ${gone.length} baselined finding(s) gone, ${noSchemaColumn.length} added column(s) the schema does not declare`,
)
process.exit(fresh.length > 0 ? 1 : 0)
