/**
 * GET /api/admin/runtime — what the database and the switches behind it are doing in this process
 * (spec 15.09): the schema version, the migrations the file has recorded, the registry steps it has
 * not run, and the seed guard's answer for this target.
 *
 * Read-only. The console renders it; nothing here applies a migration or seeds anything.
 *
 * The payload describes the install, not a workspace, so no workspace capability stands for it and
 * no key scope maps to it. It is for the install owner's own session (or the in-process hub, which
 * is the owner too) only. `CAP_ALL` is held by exactly those principals; a key holds only what its
 * scopes translate to, so a key is refused here even when the key's owner is the install owner.
 */
import { CAP_ALL } from '@learning-hub/core/auth/index'
import { SEED_PRODUCTION_OVERRIDE, readSchemaStatus, seedGuard } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  // An anonymous caller is refused for its identity before anything about this install is read.
  // Then the install owner's own session (or the in-process hub) is required: a member is refused as
  // not the owner, and an owner key is refused for lacking the install-wide capability.
  requirePrincipal(req, { capability: CAP_ALL })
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
