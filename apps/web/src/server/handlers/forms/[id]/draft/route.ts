/**
 * POST /api/forms/:id/draft — save a draft for save-and-resume (FFM-004):
 * the answers live server-side for the stated period, the server issues the
 * token, and the browser keeps it and sends it with the submission (rule 4).
 */
import { z } from 'zod'
import { getForm, saveFormDraft } from '@learning-hub/db'
import { FORM_LIMITS, FormError, assertResumeAllowed } from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, notFound } from '../../guard'
import { errorJson, safeMessage } from '../../../errors'

// The body carries the answers only: the token is issued here, never supplied
// by the caller (#3518), so no request can name a draft it was not given.
const bodySchema = z.object({
  answers: z.record(z.string(), z.unknown()),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  const form = getForm(id)
  if (!form) return notFound()
  // TMF-001 rule 6: a resumable timed form is a contradiction. The draft is
  // refused here rather than silently ignored, and the refusal carries the
  // reason so the builder can explain the switch instead of hiding it.
  try {
    assertResumeAllowed(form.timeLimitMinutes !== null)
  } catch (e) {
    if (e instanceof FormError)
      // The refusal carries the reason, but through the error envelope so a
      // message can never hand a token or a session id back to the caller.
      return errorJson({ error: safeMessage(e), code: e.code }, 409)
    throw e
  }
  const body = await readJson(req, bodySchema)
  const token = saveFormDraft(id, body.answers, FORM_LIMITS.draftRetentionDays)
  if (!token)
    return errorJson(
      { error: 'A draft token could not be issued', code: 'draft_token_unavailable' },
      503,
    )
  return Response.json(
    { saved: true, token, retentionDays: FORM_LIMITS.draftRetentionDays },
    { status: 201 },
  )
})
