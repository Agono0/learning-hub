/**
 * GET /api/curriculum/my-certificates (LMS-229). The signed-in learner's own certificates across
 * courses. The learner is the verified caller: a `userId`, `learnerId` or `actorId` query is
 * refused. There is no listing of anyone else's certificates (LMS-233 rule 6).
 */
import { listMyCertificates } from '@learning-hub/db/repos/my-certificates'
import { ApiError, withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'exam.read')
  const q = new URL(req.url).searchParams
  if (q.has('userId') || q.has('learnerId') || q.has('actorId')) {
    throw new ApiError(403, 'The list is always your own', undefined, 'actor_mismatch')
  }
  return Response.json({ ok: true, certificates: listMyCertificates(actor.actorId) })
})
