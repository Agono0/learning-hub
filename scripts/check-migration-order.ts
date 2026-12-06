/**
 * Fail if the migration registry is not strictly increasing by id.
 *
 * A squash that appends a new migration at the tail instead of its numeric position
 * breaks every handler that opens the database (assertMigrationOrder throws inside
 * initDb), which took main down four separate times tonight. Run this before pushing
 * a merge:
 *   npx tsx scripts/check-migration-order.ts
 */
import { resolve } from 'node:path'
import { migrationFileIds } from './lib/migration-file-ids.mjs'

async function main() {
  const { checked, findings } = migrationFileIds(
    resolve(__dirname, '../packages/db/src/migrations'),
  )
  if (findings.length || checked === 0) {
    for (const finding of findings)
      console.error(
        `migration filename/id mismatch: ${finding.file} expects ${finding.expected}, found ${JSON.stringify(finding.ids)}`,
      )
    if (checked === 0) console.error('migration filename/id check found no migration files')
    process.exit(1)
  }
  console.log(`migration filename/id registrations match (${checked} files)`)
  // Load after the source check, so malformed registrations are reported before evaluation.
  const { MIGRATIONS, assertMigrationOrder } = await import('../packages/db/src/migrations')

  try {
    assertMigrationOrder(MIGRATIONS)
  } catch (error) {
    console.error(`migration registry is out of order: ${(error as Error).message}`)
    process.exit(1)
  }
  console.log(`migration registry is strictly increasing (${MIGRATIONS.length} entries)`)
}
main().catch((error) => {
  console.error(error)
  process.exit(1)
})
