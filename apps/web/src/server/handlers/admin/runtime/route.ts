/**
 * GET /api/admin/runtime — what the database and the switches behind it are doing in this process
 * (spec 15.09): the schema version, the migrations the file has recorded, the registry steps it has
 * not run, and the seed guard's answer for this target.
 *
 * Read-only. The console renders it; nothing here applies a migration or seeds anything.
 */
import { readSchemaStatus } from '@learning-hub/db/repos/schema-status'
import {
  SEED_PRODUCTION_OVERRIDE,
  SEED_PRODUCTION_OVERRIDE_VALUE,
  seedGuard,
} from '@learning-hub/db/seed-guard'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  // An anonymous caller is refused for its identity before anything about this install is read, and
  // a key must hold the console capability that reads install state (#4957). Before this, mere
  // authentication was the whole gate: a `page:read` key read the schema version, the applied
  // migration list and the seed guard's answer, and a refused seed named the override variable and
  // the value that would allow it. `settings.workspace` is the capability the other admin console
  // reads ask for, and it is asked for without a workspace because this payload is the install's,
  // not one workspace's.
  requirePrincipal(req, { capability: 'settings.workspace' })
  const schema = readSchemaStatus()
  // The same guard the seed itself calls, asked the same question: this process's target.
  const seed = seedGuard({
    databasePath: process.env.LEARNING_HUB_DB,
    nodeEnv: process.env.NODE_ENV,
    override: process.env[SEED_PRODUCTION_OVERRIDE],
  })
  return Response.json({
    schema,
    seed: {
      allowed: seed.allowed,
      // The machine code, so the console can word the refusal in the reader's language.
      refusal: seed.refusal ?? null,
      // The variable that would allow a seed here, kept apart from the guard's own log line: the
      // console names it in the reader's language and shows the value as something to copy.
      override: seed.allowed
        ? null
        : { name: SEED_PRODUCTION_OVERRIDE, value: SEED_PRODUCTION_OVERRIDE_VALUE },
    },
  })
})
