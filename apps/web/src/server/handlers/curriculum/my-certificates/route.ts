/**
 * GET /api/curriculum/my-certificates (LMS-229). The signed-in learner's own certificates across
 * courses. The learner is the verified caller: a `userId`, `learnerId` or `actorId` query is
 * refused. There is no listing of anyone else's certificates (LMS-233 rule 6).
 *
 * A session, and no capability (the ruling the learner record took, 2026-12-08). The list is the
 * caller's own and the repo takes only their actor id, so the session is what bounds it. The route
 * asked for `exam.read`, which says nothing about whose certificates are being read: a key minted
 * with `exam:read` carries it, and would have listed its owner's certificates with no person
 * present. A key is refused here and the refusal says so.
 */
import { listMyCertificates } from '@learning-hub/db/repos/my-certificates'
import { ApiError, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'actor' } as const

/** What a key is told here, in one sentence, so it does not go looking for a scope. */
const KEY_REFUSAL =
  "A learner's certificates are their own. Use a signed-in session; no key scope reaches them."

export const GET = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { allowMember: true, message: KEY_REFUSAL })
  const q = new URL(req.url).searchParams
  if (q.has('userId') || q.has('learnerId') || q.has('actorId')) {
    throw new ApiError(403, 'The list is always your own', undefined, 'actor_mismatch')
  }
  return Response.json({ ok: true, certificates: listMyCertificates(principal.actorId) })
})
