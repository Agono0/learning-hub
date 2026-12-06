/**
 * Regenerate, or check, `packages/db/tests/fixtures/schema-ddl.snapshot.sql`.
 *
 * The fixture is the runtime DDL rendered from `schema.ts` by `./schema-ddl`
 * (the same statements `ensureSchema` executes on a fresh database). The test
 * `packages/db/tests/schema-ddl-snapshot.test.ts` compares it byte for byte, so
 * reorganising `schema.ts` — splitting it across files, moving a table between
 * modules — cannot silently change what a new database gets.
 *
 * Two modes, the pair `gen-key-route-policy.mjs` already uses:
 *
 *   --write   write the fixture. Only when the schema genuinely changed, and say
 *             in the PR which tables or indexes moved:
 *               npx tsx scripts/gen-schema-ddl-snapshot.ts --write
 *
 *   --check   render, compare with the committed fixture, print what moved and the
 *             diff, and exit 1 if they differ. This is the default, and it is what
 *             `npm run check:schema-ddl` runs, so a migration that changes the
 *             schema without regenerating the fixture fails a named gate instead of
 *             leaving the suite red for whoever notices next.
 *
 * The check names the statements that moved before it prints the diff, because
 * "620 tables, not 619" does not say which table.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { schemaIndexSql, schemaTableSql } from '../packages/db/src/schema-ddl'

const target = join('packages', 'db', 'tests', 'fixtures', 'schema-ddl.snapshot.sql')

function render(): { body: string; tables: number; indexes: number } {
  const tables = schemaTableSql()
  const indexes = schemaIndexSql()
  const body = [
    `-- schema-ddl snapshot: ${tables.length} CREATE TABLE, ${indexes.length} CREATE INDEX`,
    ...tables.map((sql) => sql + ';'),
    ...indexes.map((sql) => sql + ';'),
    '',
  ].join('\n')
  return { body, tables: tables.length, indexes: indexes.length }
}

/** How many parentheses a line opens, net. A statement ends when the balance is back to zero. */
function balance(line: string): number {
  let depth = 0
  for (const char of line) {
    if (char === '(') depth += 1
    else if (char === ')') depth -= 1
  }
  return depth
}

/** Every statement in a snapshot, keyed `TABLE name` / `INDEX name`, value the whole statement. */
function statements(text: string): Map<string, string> {
  const out = new Map<string, string>()
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^CREATE (?:UNIQUE )?(TABLE|INDEX) IF NOT EXISTS `([^`]+)`/.exec(lines[i])
    if (!match) continue
    const body = [lines[i]]
    // A CREATE INDEX is usually one line, but a partial index ends in `WHERE ...;` and a CREATE
    // TABLE runs to its closing line. Counting parentheses is the rule that covers both; ending a
    // statement at the first line that looks closed swallows the next several, which is how a count
    // of indexes came back eight short while every name it did find was right.
    let depth = balance(lines[i])
    let j = i
    while (depth > 0 && j + 1 < lines.length) {
      j += 1
      body.push(lines[j])
      depth += balance(lines[j])
    }
    out.set(`${match[1]} ${match[2]}`, body.join('\n'))
    i = j
  }
  return out
}
function count(map: Map<string, string>, kind: 'TABLE' | 'INDEX'): number {
  return [...map.keys()].filter((key) => key.startsWith(`${kind} `)).length
}

function reportMoved(committed: string, rendered: string): void {
  const before = statements(committed)
  const after = statements(rendered)
  const added = [...after.keys()].filter((key) => !before.has(key))
  const removed = [...before.keys()].filter((key) => !after.has(key))
  const changed = [...after.keys()].filter(
    (key) => before.has(key) && before.get(key) !== after.get(key),
  )
  if (added.length > 0) console.error(`  added:   ${added.join(', ')}`)
  if (removed.length > 0) console.error(`  removed: ${removed.join(', ')}`)
  if (changed.length > 0) console.error(`  changed: ${changed.join(', ')}`)
  if (added.length + removed.length + changed.length === 0)
    console.error('  no statement differs by name: the difference is whitespace or ordering')
}

const args = new Set(process.argv.slice(2))
const write = args.has('--write')
const unknown = [...args].filter((arg) => arg !== '--write' && arg !== '--check')
if (unknown.length > 0) {
  console.error(`gen-schema-ddl-snapshot: unknown argument ${unknown.join(' ')}`)
  console.error('usage: npx tsx scripts/gen-schema-ddl-snapshot.ts [--write|--check]')
  process.exit(2)
}

const { body, tables, indexes } = render()

if (write) {
  writeFileSync(target, body)
  console.log(`wrote ${target}: ${tables} tables, ${indexes} indexes`)
  process.exit(0)
}

let committed: string
try {
  committed = readFileSync(target, 'utf8')
} catch {
  console.error(`gen-schema-ddl-snapshot: ${target} is missing. Run: --write`)
  process.exit(1)
}

if (committed === body) {
  console.log(`gen-schema-ddl-snapshot: ${target} matches: ${tables} tables, ${indexes} indexes`)
  process.exit(0)
}

const before = statements(committed)
console.error(`gen-schema-ddl-snapshot: ${target} is not what schema.ts renders.`)
console.error(`  committed: ${count(before, 'TABLE')} tables, ${count(before, 'INDEX')} indexes`)
console.error(`  rendered:  ${tables} tables, ${indexes} indexes`)
reportMoved(committed, body)

// The diff goes through a temp file rather than a string comparison, so the reader sees the
// statements that moved in the same shape the fixture has them.
const scratch = mkdtempSync(join(tmpdir(), 'schema-ddl-'))
const rendered = join(scratch, 'rendered.sql')
writeFileSync(rendered, body)
const diff = spawnSync('diff', ['-u', target, rendered], { encoding: 'utf8' })
if (diff.stdout) console.error(diff.stdout.trimEnd())
else console.error('(no line diff: the files differ only in trailing whitespace)')
console.error('Run: npx tsx scripts/gen-schema-ddl-snapshot.ts --write')
process.exit(1)
