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
import { ApiError, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

export const GET = withRoute(async (req: Request) => {
  // An anonymous caller is refused for its identity before anything about this install is read.
  const principal = requirePrincipal(req)
  // What is behind this answer is the install itself: the schema version, the migrations the file
  // has recorded, and the seed guard's verdict with the name and value of the variable that would
  // override it. No workspace is named, so there is no seat and no workspace capability to bind it
  // to, and a key borrows its owner's reach - so the gate is the install owner, asked here.
  if (!principal.isOwner) throw new ApiError(403, 'Not allowed', undefined, 'not_owner')
  // `isOwner` is true for the owner's own key as well as the owner's session
  // (`packages/core/src/auth/principal.ts:223`), and a key is a credential that acts with nobody
  // present. The runtime view names this install's schema, the migrations its file records and the
  // variable that would allow a seed here, so a key must hold the capability itself: no scope in
  // `SCOPE_CAPABILITIES` carries `settings.workspace`, so every key is refused and the session
  // stays the way in. If a key scope is ever wanted here, add it to `SCOPE_CAPABILITIES` and this
  // line starts allowing it.
  requireKeyHolds(principal, 'settings.workspace')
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
