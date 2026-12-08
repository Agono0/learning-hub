/**
 * POST /api/exam-profiles/templates/[id]/start - start a profile from a template
 * (spec 24/22 ARE-222 rules 1 and 4).
 *
 * The new profile gets a deep copy of the structure and nothing else: no questions, no link back
 * to the template. Its source note is stated, never left blank: a template's numbers are only as
 * good as the profile it was saved from, so the profile says so until the author replaces the note.
 */
import { z } from 'zod'
import { createProfileFromBlueprint } from '@learning-hub/db/repos/exam-blueprints'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace } from '../../../_shared'

export const access = { public: false, scope: 'actor', capability: 'exam.sit' } as const

const startSchema = z.object({
  nameEn: z.string().trim().min(1).max(120),
  nameAr: z.string().trim().min(1).max(120),
  regionTag: z.string().trim().max(60).default('any'),
  language: z.enum(['en', 'ar']).default('en'),
  sourceNote: z.string().trim().max(500).optional(),
})

const DEFAULT_SOURCE_NOTE =
  'Started from a template. The numbers are not checked against an official source.'

type Ctx = { params: Promise<{ id: string }> }

/** POST /api/exam-profiles/templates/[id]/start. */
export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = Number((await ctx.params).id)
  if (!Number.isInteger(id) || id <= 0)
    return Response.json({ error: 'Invalid id' }, { status: 400 })
  const body = await readJson(req, startSchema)
  const profile = createProfileFromBlueprint(
    id,
    {
      nameEn: body.nameEn,
      nameAr: body.nameAr,
      regionTag: body.regionTag,
      language: body.language,
      sourceNote: body.sourceNote ?? DEFAULT_SOURCE_NOTE,
    },
    { workspaceId },
  )
  if (!profile) throw new ApiError(404, 'Template not found', undefined, 'template_not_found')
  return Response.json({ profile }, { status: 201 })
})
