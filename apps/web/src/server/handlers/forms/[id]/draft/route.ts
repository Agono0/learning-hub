/**
 * POST /api/forms/:id/draft — save a draft for save-and-resume (FFM-004):
 * the answers live server-side for the stated period, the browser keeps
 * only the token (rule 4). GET /api/forms/draft/:token resumes it (in the
 * sibling route file under the literal `draft` segment).
 */
import { z } from 'zod'
import { getForm, saveFormDraft } from '@learning-hub/db'
import { FORM_LIMITS } from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, notFound } from '../../guard'

const bodySchema = z.object({
  token: z.string().trim().min(16).max(300),
  answers: z.record(z.string(), z.unknown()),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  if (!getForm(id)) return notFound()
  const body = await readJson(req, bodySchema)
  saveFormDraft(id, body.token, body.answers, FORM_LIMITS.draftRetentionDays)
  return Response.json(
    { saved: true, retentionDays: FORM_LIMITS.draftRetentionDays },
    { status: 201 },
  )
})
