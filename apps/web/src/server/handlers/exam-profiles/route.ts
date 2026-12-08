/**
 * Exam profiles (spec 24/01 ARE-001).
 *
 * GET  /api/exam-profiles - active profiles, the bundled starting points and
 *      the catalog key for their disclaimer. `?archived=1` lists the archived
 *      ones instead. Each profile carries its reference counts and whether it
 *      can be deleted outright (ARE-019 rule 1).
 * POST /api/exam-profiles - create from a blank draft, from a preset copy, or
 *      as a duplicate of an existing profile (ARE-018: the copy is independent
 *      and starts unshared).
 *
 * Saving runs both layers: zod rejects a malformed body, then
 * `validateExamProfile` rejects a well-typed but invalid paper and returns every
 * violation with the path that failed, so the editor can point at the row.
 */
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import {
  EXAM_PROFILE_PRESETS,
  PRESET_DISCLAIMER_KEY,
  canHardDelete,
  findPreset,
  validateExamProfile,
  type ExamProfileDraft,
} from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { createExamProfileSchema } from './schema'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace } from './_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

/** GET /api/exam-profiles. */
export const GET = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const archived = new URL(req.url).searchParams.get('archived') === '1'
  const profiles = examProfilesRepo
    .listExamProfiles({ workspaceId, archivedOnly: archived })
    .map((profile) => {
      const references = examProfilesRepo.examProfileReferenceCounts(profile.id)
      return { ...profile, references, deletable: canHardDelete(references) }
    })
  return Response.json({
    profiles,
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

/** POST /api/exam-profiles { presetId } | { draft } | { duplicateId }. */
export const POST = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const body = await readJson(req, createExamProfileSchema)
  if ('duplicateId' in body) {
    const copy = examProfilesRepo.duplicateExamProfile(body.duplicateId, { workspaceId })
    if (!copy) return Response.json({ error: 'Exam profile not found' }, { status: 404 })
    return Response.json({ profile: copy }, { status: 201 })
  }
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
