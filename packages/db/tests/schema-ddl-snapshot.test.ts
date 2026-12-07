/**
 * The runtime DDL a fresh database gets must not change when `schema.ts` is
 * reorganised.
 *
 * `ensureSchema` builds CREATE TABLE / CREATE INDEX from the drizzle schema via
 * `getTableConfig`, so the schema file layout is invisible to it *unless* a move
 * drops a table, changes a column, or reorders the output. This test renders the
 * same two generators the open path calls and compares the result byte for byte
 * with the committed fixture, which is what the single-file `schema.ts` produced.
 *
 * Regenerate the fixture only when the schema really changed:
 *   npx tsx scripts/gen-schema-ddl-snapshot.ts --write
 *
 * `npm run check:schema-ddl` is the read-only half of that pair: it renders the DDL,
 * compares it with the fixture and prints the statements that moved.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { schemaIndexSql, schemaTableSql } from '../src/schema-ddl'

const TABLE_COUNT = 623
const INDEX_COUNT = 683

function render(): string {
  const tables = schemaTableSql()
  const indexes = schemaIndexSql()
  return [
    `-- schema-ddl snapshot: ${tables.length} CREATE TABLE, ${indexes.length} CREATE INDEX`,
    ...tables.map((sql) => sql + ';'),
    ...indexes.map((sql) => sql + ';'),
    '',
  ].join('\n')
}

describe('schema DDL snapshot', () => {
  it('renders every table and index the fixture records', () => {
    expect(schemaTableSql()).toHaveLength(TABLE_COUNT)
    expect(schemaIndexSql()).toHaveLength(INDEX_COUNT)
  })

  it('renders the same DDL as the committed fixture, byte for byte', () => {
    const fixture = readFileSync(join(__dirname, 'fixtures', 'schema-ddl.snapshot.sql'), 'utf8')
    const rendered = render()
    if (rendered === fixture) return

    const a = fixture.split('\n')
    const b = rendered.split('\n')
    const at = a.findIndex((line, i) => line !== b[i])
    throw new Error(
      [
        `runtime DDL differs from the fixture at line ${at + 1}`,
        `  fixture: ${a[at] ?? '<end of file>'}`,
        `  now:     ${b[at] ?? '<end of file>'}`,
        `  fixture ${a.length} lines, now ${b.length} lines`,
        'If the schema genuinely changed, regenerate with: npx tsx scripts/gen-schema-ddl-snapshot.ts --write',
        'Read-only check, the one the gate runs: npm run check:schema-ddl',
      ].join('\n'),
    )
  })
})
