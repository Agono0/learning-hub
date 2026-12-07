/**
 * One offline exam pack (spec 24/07 ARE-086, ARE-088).
 *
 * GET    /api/exam-packs/[id] - the pack with its sealed paper, for an
 *        offline start or a sync.
 * DELETE /api/exam-packs/[id] - remove it from this device (ARE-088 rule 3).
 */
import * as examPacksRepo from '@learning-hub/db/repos/exam-packs'
import { withRoute } from '@/lib/api'
import { examRequest } from '../../exam-profiles/_shared'
import { routeId, type IdContext } from '../../exam-dates/_shared'

/** GET /api/exam-packs/[id]. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const { workspaceId } = await examRequest(req, 'exam.read')
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const pack = examPacksRepo.getExamPack(id, { workspaceId })
  if (!pack) return Response.json({ error: 'Exam pack not found' }, { status: 404 })
  return Response.json({ pack })
})

/** DELETE /api/exam-packs/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const { workspaceId } = await examRequest(req, 'exam.sit')
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!examPacksRepo.deleteExamPack(id, { workspaceId })) {
    return Response.json({ error: 'Exam pack not found' }, { status: 404 })
  }
  return Response.json({ deleted: true })
})
