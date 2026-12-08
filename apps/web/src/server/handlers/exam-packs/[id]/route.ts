/**
 * One offline exam pack (spec 24/07 ARE-086, ARE-088).
 *
 * GET    /api/exam-packs/[id] - the pack's summary. The sealed paper, answer key
 *        included, comes back only when the caller asks for it with
 *        `?include=paper`; the list is how a client sees what exists, because it
 *        already answers summaries without the paper (listExamPacks).
 * DELETE /api/exam-packs/[id] - remove it from this device (ARE-088 rule 3).
 *
 * Both ask `study.state`, which no scope grants on purpose
 * (packages/core/src/publicapi/scopes.ts:75-78): a pack carries the answer key, so no
 * API key reaches these rows at all.
 */
import * as examPacksRepo from '@learning-hub/db/repos/exam-packs'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { examWorkspace } from '../../exam-profiles/_shared'
import { routeId, type IdContext } from '../../exam-dates/_shared'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

/** GET /api/exam-packs/[id]. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'study.state' }))
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const pack = examPacksRepo.getExamPack(id, { workspaceId })
  if (!pack) return Response.json({ error: 'Exam pack not found' }, { status: 404 })
  // A pack fetched by id is not a pack handed out with its answers.
  if (new URL(req.url).searchParams.get('include') !== 'paper') {
    const { paper: _paper, ...summary } = pack
    return Response.json({ pack: summary })
  }
  return Response.json({ pack })
})

/** DELETE /api/exam-packs/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'study.state' }))
  const id = await routeId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!examPacksRepo.deleteExamPack(id, { workspaceId })) {
    return Response.json({ error: 'Exam pack not found' }, { status: 404 })
  }
  return Response.json({ deleted: true })
})
