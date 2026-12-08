/**
 * /api/onboarding/placement/result — a learner's placement result (spec 20.7, LMS-081).
 *
 * GET ?courseId= → { result, history }. `result` is the newest check and is null when the learner
 * never took one: a skipped check is never shown later as if it had been taken (rule 8). The result
 * says how many items were right and the unit the plan starts at, and carries no grade.
 */
import { z } from 'zod'
import { readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { placementHistory } from '@learning-hub/db/repos/placement'
import { PLACEMENT_RESULT_NOTES } from '@learning-hub/core/courses'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({ courseId: z.coerce.number().int().positive() })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { courseId } = readQuery(req, querySchema)
  const history = placementHistory(principal.actorId, courseId)
  return Response.json({ result: history[0] ?? null, history, notes: PLACEMENT_RESULT_NOTES })
})
