/**
 * POST /api/exam-profiles/[id]/restore - bring an archived profile back into
 * the picker and the list (spec 24/01 ARE-019 rule 3).
 */
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examProfileId, examWorkspace, type IdContext } from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'exam.sit' } as const

/** POST /api/exam-profiles/[id]/restore. */
export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!examProfilesRepo.restoreExamProfile(id, { workspaceId })) {
    return Response.json({ error: 'Exam profile not found' }, { status: 404 })
  }
  return Response.json({ profile: examProfilesRepo.getExamProfile(id, { workspaceId }) })
})
