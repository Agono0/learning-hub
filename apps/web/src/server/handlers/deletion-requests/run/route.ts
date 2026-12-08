/**
 * /api/deletion-requests/run — run the deletions whose date has passed (spec 22.17, REL-1905).
 *
 * The local server sweeps this on its own (`apps/server/src/deletion-runtime.ts`); this route is the
 * same sweep, callable, so an operator can run it after a restore and a test can drive it without
 * waiting for a timer. It is the install owner's route: it deletes accounts, so a member session
 * cannot reach it.
 *
 * The answer is the run summary and the run record's id. Nothing identifying an account comes back.
 */
import { runDueDeletions } from '@learning-hub/db/repos/account-deletion'
import { getOwnerActorId } from '@learning-hub/db/repos/owner-auth'
import { ownerHandle } from '@learning-hub/db/repos/plan-shares'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const owner = getOwnerActorId()
  if (!owner || principal.actorId !== owner) {
    return Response.json(
      {
        error: 'Only the owner of this install can run scheduled deletions.',
        code: 'owner_required',
      },
      { status: 403 },
    )
  }
  const summary = runDueDeletions({
    now: new Date().toISOString(),
    aliasFor: () => ownerHandle(),
  })
  return Response.json({
    ok: true,
    runId: summary.runId,
    completed: summary.completed,
    failed: summary.failed,
    paused: summary.paused,
    counts: summary.counts,
  })
})
