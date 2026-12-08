/**
 * POST /api/share/plan/withdraw — withdraw one plan share (PLN-234).
 *
 * Withdrawing is idempotent: a second call changes nothing and keeps the first time, so a double
 * tap or a retried request cannot move the record. The row stays, its token hash stays reserved, and
 * the link is dead for good.
 */
import { z } from 'zod'
import { jsonError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { withdrawPlanShare } from '@learning-hub/db/repos/plan-shares'

export const access = { public: false, scope: 'actor', capability: 'sharing.publish' } as const

const bodySchema = z.object({ shareId: z.string().min(1).max(120) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'sharing.publish')
  const { shareId } = await readJson(req, bodySchema)
  const result = withdrawPlanShare({ shareId, actorId: principal.actorId })
  if (!result.ok) {
    if (result.refusal === 'not-found')
      return jsonError(404, 'That share does not exist', undefined, 'not_found')
    return jsonError(403, 'Only the owner can withdraw this share', undefined, 'not_owner')
  }
  return Response.json({ ok: true, changed: result.changed, revokedAt: result.share.revokedAt })
})
