/**
 * Fail if the migration registry is not strictly increasing by id.
 *
 * A squash that appends a new migration at the tail instead of its numeric position
 * breaks every handler that opens the database (assertMigrationOrder throws inside
 * initDb), which took main down four separate times tonight. Run this before pushing
 * a merge:
 *   npx tsx scripts/check-migration-order.ts
 */
import { MIGRATIONS, assertMigrationOrder } from '../packages/db/src/migrations'

try {
  assertMigrationOrder(MIGRATIONS)
} catch (error) {
  console.error(`migration registry is out of order: ${(error as Error).message}`)
  process.exit(1)
}
console.log(`migration registry is strictly increasing (${MIGRATIONS.length} entries)`)
