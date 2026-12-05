/**
 * Regenerate `packages/db/tests/fixtures/schema-ddl.snapshot.sql`.
 *
 * The fixture is the runtime DDL rendered from `schema.ts` by `./schema-ddl`
 * (the same statements `ensureSchema` executes on a fresh database). The test
 * `packages/db/tests/schema-ddl-snapshot.test.ts` compares it byte for byte, so
 * reorganising `schema.ts` — splitting it across files, moving a table between
 * modules — cannot silently change what a new database gets.
 *
 * Regenerate ONLY when the schema genuinely changed, and say in the PR which
 * tables or indexes moved:
 *   npx tsx scripts/gen-schema-ddl-snapshot.ts
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { schemaIndexSql, schemaTableSql } from '../packages/db/src/schema-ddl'

const tables = schemaTableSql()
const indexes = schemaIndexSql()
const body = [
  `-- schema-ddl snapshot: ${tables.length} CREATE TABLE, ${indexes.length} CREATE INDEX`,
  ...tables.map((sql) => sql + ';'),
  ...indexes.map((sql) => sql + ';'),
  '',
].join('\n')

const target = join('packages', 'db', 'tests', 'fixtures', 'schema-ddl.snapshot.sql')
writeFileSync(target, body)
console.log(`wrote ${target}: ${tables.length} tables, ${indexes.length} indexes`)
