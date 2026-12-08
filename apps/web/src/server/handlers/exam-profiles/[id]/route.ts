/**
 * One exam profile (spec 24/01 ARE-001 to ARE-006).
 *
 * GET    /api/exam-profiles/[id] - the profile, its stored versions and its
 *        recent sittings.
 * PATCH  /api/exam-profiles/[id] - save an edited draft (version bumps only
 *        when the paper changed).
 * DELETE /api/exam-profiles/[id] - archive; attempts stay readable.
 */
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { validateExamProfile } from '@learning-hub/core/exam-profiles'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examProfileId, examWorkspace, type IdContext } from '../_shared'
import { updateExamProfileSchema } from '../schema'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

/** GET /api/exam-profiles/[id]. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const profile = examProfilesRepo.getExamProfile(id, { workspaceId })
  if (!profile) return Response.json({ error: 'Exam profile not found' }, { status: 404 })
  return Response.json({
    profile,
    versions: examProfilesRepo.listExamProfileVersions(id, { workspaceId }),
    attempts: examProfilesRepo.listExamAttempts({ workspaceId }, id).map((a) => ({
      id: a.id,
      status: a.status,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      fraction: a.score?.fraction ?? null,
      passed: a.passed,
      bandNameEn: a.bandNameEn,
      bandNameAr: a.bandNameAr,
    })),
  })
})

/** PATCH /api/exam-profiles/[id] { draft }. */
export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const { draft } = await readJson(req, updateExamProfileSchema)
  const violations = validateExamProfile(draft)
  if (violations.length > 0) {
    return Response.json({ error: 'Invalid exam profile', violations }, { status: 400 })
  }
  const profile = examProfilesRepo.updateExamProfile(id, draft, { workspaceId })
  if (!profile) return Response.json({ error: 'Exam profile not found' }, { status: 404 })
  return Response.json({ profile })
})

/** DELETE /api/exam-profiles/[id] - archive, never delete. */
export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const archived = examProfilesRepo.archiveExamProfile(id, { workspaceId })
  if (!archived) return Response.json({ error: 'Exam profile not found' }, { status: 404 })
  return Response.json({ archived: true })
})
