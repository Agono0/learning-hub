/**
 * The learner's own result (LMS-155). GET returns the released mark, its band, the rubric values,
 * the release date and any correction for one learner. Another learner's submission is not found,
 * and a held mark carries no value.
 */
import { completionOf, learnerResult } from '@learning-hub/db/repos/result'
import { withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const url = new URL(req.url)
  const raw = url.searchParams.get('submissionId')
  if (raw === null) return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
  const submissionId = Number(raw)
  if (!Number.isInteger(submissionId) || submissionId <= 0) {
    return Response.json({ ok: false, error: 'pass submissionId' }, { status: 400 })
  }
  const claimed = url.searchParams.get('learnerId')
  const learnerId = (await courseActor(req, 'content.read')).actorId
  if (claimed !== null && claimed !== learnerId) {
    return Response.json({ ok: false, error: 'actor_mismatch' }, { status: 403 })
  }
  const locale = url.searchParams.get('locale') ?? 'en'
  const result = learnerResult(submissionId, learnerId, Date.now(), undefined, locale)
  if (!result) return Response.json({ ok: false, error: 'not_found' }, { status: 404 })
  return Response.json({ ok: true, ...result, completion: completionOf(submissionId) })
})
