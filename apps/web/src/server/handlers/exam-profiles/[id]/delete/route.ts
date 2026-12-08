/**
 * POST /api/exam-profiles/[id]/delete - remove a profile and its versions, but
 * only when nothing references it (spec 24/01 ARE-019 rules 1 and 4).
 *
 * A profile with sittings, packs, exam dates or authored content answers 409
 * with the counts, and the editor offers Archive instead.
 */
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { profileReferenceBlockers } from '@learning-hub/core/exam-profiles'
import { withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examProfileId, examWorkspace, type IdContext } from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'exam.sit' } as const

/** POST /api/exam-profiles/[id]/delete. */
export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const outcome = examProfilesRepo.deleteExamProfileIfUnreferenced(id, { workspaceId })
  if (outcome.deleted) return Response.json({ deleted: true })
  if (outcome.reason === 'not_found') {
    return Response.json({ error: 'Exam profile not found' }, { status: 404 })
  }
  return Response.json(
    {
      error: 'Exam profile is in use',
      references: outcome.counts,
      blockers: profileReferenceBlockers(outcome.counts),
    },
    { status: 409 },
  )
})
