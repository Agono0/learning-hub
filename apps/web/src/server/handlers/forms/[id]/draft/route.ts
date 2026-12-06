/**
 * POST /api/forms/:id/draft — save a draft for save-and-resume (FFM-004):
 * the answers live server-side for the stated period, the browser keeps
 * only the token (rule 4). POST /api/forms/draft resumes it, with the token in
 * the body: a token in a path segment would reach access logs and referrer
 * headers, so the read never takes one from the URL.
 */
import { z } from 'zod'
import { getForm, saveFormDraft } from '@learning-hub/db/repos/forms'
import { FORM_LIMITS, FormError, assertResumeAllowed } from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, notFound } from '../../guard'
import { errorJson, safeMessage } from '../../../errors'

const bodySchema = z.object({
  token: z.string().trim().min(16).max(300),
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
  // A token already bound to another form is refused, not rewritten (#3518).
  if (!saveFormDraft(id, body.token, body.answers, FORM_LIMITS.draftRetentionDays))
    return errorJson(
      { error: 'That draft token is already in use', code: 'draft_token_taken' },
      409,
    )
  return Response.json(
    { saved: true, retentionDays: FORM_LIMITS.draftRetentionDays },
    { status: 201 },
  )
})
