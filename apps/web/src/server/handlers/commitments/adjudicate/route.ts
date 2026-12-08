/**
 * POST /api/commitments/adjudicate — persist the weekly adjudication (spec
 * 31/ECO-1006). The read path stays pure: GET /api/commitments only previews
 * what this would decide, and this explicit call is the only writer. Idempotent,
 * so a client may call it on every app open. No actor or owner field: the route
 * takes no identity from the caller and their lead wires requirePrincipal at
 * merge, exactly like its neighbours.
 */
import { adjudicateCommitments } from '@learning-hub/db/repos/commitments'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const tzOffset = tzOffsetFromQuery(req)
  const adjudications = adjudicateCommitments({ tzOffset })
  return Response.json({
    ok: true,
    changed: adjudications.filter((a) => a.changed).length,
    adjudications,
  })
})
