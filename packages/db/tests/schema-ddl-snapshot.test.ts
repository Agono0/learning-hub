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
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getRawDb } from '../src/client'
import '../src/migrations'
import {
  renderSchemaDdlSnapshot,
  schemaIndexSql,
  schemaTableSql,
  unmodelledSchemaSql,
} from '../src/schema-ddl'

/**
 * The counts the fixture's own header records, parsed rather than typed here.
 *
 * They used to be five constants in this file, and 772 (`page-purge-ledger`) added `page_purges`,
 * regenerated the fixture - whose header then said 625 - and left `TABLE_COUNT` at 624. The byte
 * comparison stayed green and the count assertion went red on main, which is the wrong way round: a
 * hand-kept number beside a generated file drifts the next time a migration adds a table, and the
 * number is the one thing the generated file already knows.
 */
function fixtureCounts(): {
  tables: number
  indexes: number
  views: number
  triggers: number
  virtualTables: number
} {
  const fixture = readFileSync(join(__dirname, 'fixtures', 'schema-ddl.snapshot.sql'), 'utf8')
  const header = fixture.split('\n', 1)[0] ?? ''
  const count = (label: string): number => {
    const match = new RegExp(`(\\d+) ${label}`).exec(header)
    if (!match) throw new Error(`snapshot header records no ${label} count: ${header}`)
    return Number(match[1])
  }
  return {
    tables: count('CREATE TABLE'),
    indexes: count('CREATE INDEX'),
    views: count('CREATE VIEW'),
    triggers: count('CREATE TRIGGER'),
    virtualTables: count('CREATE VIRTUAL TABLE'),
  }
}

/** The snapshot, rendered once: the schema's own DDL plus what only a migrated database has. */
let cached: string | null = null
function render(): string {
  if (cached) return cached
  const dir = mkdtempSync(join(tmpdir(), 'schema-ddl-test-'))
  process.env.LEARNING_HUB_DB = join(dir, 'snapshot.db')
  const { body } = renderSchemaDdlSnapshot(getRawDb())
  rmSync(dir, { recursive: true, force: true })
  cached = body
  return body
}

describe('schema DDL snapshot', () => {
  it('renders every table and index the fixture records', () => {
    const counts = fixtureCounts()
    expect(schemaTableSql()).toHaveLength(counts.tables)
    expect(schemaIndexSql()).toHaveLength(counts.indexes)
    const unmodelled = unmodelledSchemaSql(getRawDb())
    expect(unmodelled.views).toHaveLength(counts.views)
    expect(unmodelled.triggers).toHaveLength(counts.triggers)
    expect(unmodelled.virtualTables).toHaveLength(counts.virtualTables)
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
