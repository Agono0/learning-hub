/**
 * /api/exam-profiles/templates - exam templates (spec 24/22 ARE-222, ARE-227).
 *
 * A template is the structure of an exam without its questions: a stored blueprint, scoped to
 * the caller's workspace. Local only, there is no marketplace.
 *
 * GET  - the workspace's live templates, newest first.
 * POST { profileId, nameEn?, nameAr?, authorCredit? } - save a profile's structure as a template.
 *      The structure is validated by the same engine a hand-built exam runs, a taken name is
 *      refused with 409, and the questions of the source profile are never copied.
 */
import { z } from 'zod'
import {
  createExamBlueprint,
  examBlueprintNameTaken,
  listExamBlueprints,
} from '@learning-hub/db/repos/exam-blueprints'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace } from '../_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

const createSchema = z.object({
  profileId: z.number().int().positive(),
  nameEn: z.string().trim().min(1).max(120).optional(),
  nameAr: z.string().trim().min(1).max(120).optional(),
  authorCredit: z.string().trim().max(200).optional(),
})

/** GET /api/exam-profiles/templates. */
export const GET = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  return Response.json({
    templates: listExamBlueprints({ workspaceId }).map((t) => ({
      id: t.id,
      nameEn: t.nameEn,
      nameAr: t.nameAr,
      authorCredit: t.authorCredit,
      provenance: t.provenance,
      sections: t.config.sections.length,
      totalMinutes: t.config.timing.totalMinutes,
      createdAt: t.createdAt,
    })),
  })
})

/** POST /api/exam-profiles/templates. */
export const POST = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const body = await readJson(req, createSchema)
  const profile = examProfilesRepo.getExamProfile(body.profileId, { workspaceId })
  if (!profile) throw new ApiError(404, 'Exam profile not found', undefined, 'profile_not_found')
  const nameEn = body.nameEn ?? profile.nameEn
  if (examBlueprintNameTaken(nameEn, { workspaceId })) {
    throw new ApiError(409, 'A template with that name already exists', undefined, 'name_taken')
  }
  const template = createExamBlueprint(
    {
      nameEn,
      nameAr: body.nameAr ?? profile.nameAr,
      config: profile.config,
      provenance: { source: 'exam', ref: String(profile.id) },
      authorCredit: body.authorCredit ?? '',
    },
    { workspaceId },
  )
  return Response.json({ template: { id: template.id, nameEn: template.nameEn } }, { status: 201 })
})
