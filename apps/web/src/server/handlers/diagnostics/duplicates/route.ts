/**
 * /api/diagnostics/duplicates — rows that break a uniqueness rule the app relies on
 * (spec 22.9 REL-1003).
 *
 * GET answers with what the scan found: for each set, the groups that carry the same key twice, the
 * age of each group, and whether the constraint that should have prevented it is actually in the
 * live database. It writes nothing, and there is no POST: which certificate is the real one is a
 * person's decision, not a delete this route may make.
 *
 * The answer also carries what could not be checked, with the reason, so a screen built on this
 * route cannot show an all-clear that hides a set it never ran.
 */
import { db } from '@learning-hub/db/client'
import { findDuplicates } from '@learning-hub/db/repos/duplicates'
import { withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'actor', capability: 'settings.read' } as const

export const GET = withRoute(async (req: Request) => {
  requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  const scan = findDuplicates(db)
  return Response.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    limit: 200,
    findings: scan.findings,
    unchecked: scan.unchecked,
    uncheckedIndexes: scan.uncheckedIndexes,
    liveConstraints: scan.liveConstraints,
    reachedLimit: scan.reachedLimit,
  })
})
