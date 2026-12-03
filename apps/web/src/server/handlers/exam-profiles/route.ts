/**
 * Exam profiles (spec 24/01 ARE-001).
 *
 * GET  /api/exam-profiles - active profiles, the bundled starting points and
 *      the catalog key for their disclaimer.
 * POST /api/exam-profiles - create from a blank draft or from a preset copy.
 *
 * Saving runs both layers: zod rejects a malformed body, then
 * `validateExamProfile` rejects a well-typed but invalid paper and returns every
 * violation with the path that failed, so the editor can point at the row.
 */
import { examProfilesRepo } from '@learning-hub/db'
import {
  EXAM_PROFILE_PRESETS,
  PRESET_DISCLAIMER_KEY,
  findPreset,
  validateExamProfile,
  type ExamProfileDraft,
} from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { createExamProfileSchema } from './schema'
import { examRequest } from './_shared'

/** GET /api/exam-profiles. */
export const GET = withRoute(async (req: Request) => {
  const { workspaceId } = await examRequest(req)
  return Response.json({
    profiles: examProfilesRepo.listExamProfiles({ workspaceId }),
    presets: EXAM_PROFILE_PRESETS,
    disclaimerKey: PRESET_DISCLAIMER_KEY,
  })
})

/** The draft a preset copy starts from; the copy stays editable. */
function draftFromPreset(presetId: string): ExamProfileDraft {
  const preset = findPreset(presetId)
  if (!preset) throw new ApiError(404, 'Unknown preset')
  return {
    nameEn: preset.nameEn,
    nameAr: preset.nameAr,
    regionTag: preset.regionTag,
    language: preset.language,
    sourceNote: preset.sourceNote,
    config: preset.config,
  }
}

/** POST /api/exam-profiles { presetId } | { draft }. */
export const POST = withRoute(async (req: Request) => {
  const { workspaceId } = await examRequest(req)
  const body = await readJson(req, createExamProfileSchema)
  const fromPreset = 'presetId' in body
  const draft = fromPreset ? draftFromPreset(body.presetId) : body.draft
  const violations = validateExamProfile(draft)
  if (violations.length > 0) {
    return Response.json({ error: 'Invalid exam profile', violations }, { status: 400 })
  }
  const profile = fromPreset
    ? examProfilesRepo.createExamProfile(draft, {
        workspaceId,
        origin: 'preset',
        presetId: body.presetId,
      })
    : examProfilesRepo.createExamProfile(draft, { workspaceId })
  return Response.json({ profile }, { status: 201 })
})
