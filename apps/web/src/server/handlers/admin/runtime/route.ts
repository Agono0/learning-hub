/**
 * GET /api/admin/runtime — what the database and the switches behind it are doing in this process
 * (spec 15.09): the schema version, the migrations the file has recorded, the registry steps it has
 * not run, and the seed guard's answer for this target.
 *
 * Read-only. The console renders it; nothing here applies a migration or seeds anything.
 */
import { readSchemaStatus } from '@learning-hub/db/repos/schema-status'
import { SEED_PRODUCTION_OVERRIDE, seedGuard } from '@learning-hub/db/seed-guard'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  // An anonymous caller is refused for its identity before anything about this install is read.
  requirePrincipal(req)
  const schema = readSchemaStatus()
  // The same guard the seed itself calls, asked the same question: this process's target.
  const seed = seedGuard({
    databasePath: process.env.LEARNING_HUB_DB,
    nodeEnv: process.env.NODE_ENV,
    override: process.env[SEED_PRODUCTION_OVERRIDE],
  })
  return Response.json({
    schema,
    seed: { allowed: seed.allowed, refusal: seed.refusal ?? null, message: seed.message },
  })
})
