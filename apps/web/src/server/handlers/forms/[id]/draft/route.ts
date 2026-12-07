/**
 * POST /api/forms/:id/draft — save a draft for save-and-resume (FFM-004):
 * the answers live server-side for the stated period and the server issues the
 * token; the browser keeps it and sends it back (rule 4). A caller that brings
 * its own token keeps that contract, and a token bound to another form is
 * refused. POST /api/forms/draft resumes a draft, with the token in the body: a
 * token in a path segment would reach access logs and referrer headers, so the
 * read never takes one from the URL.
 */
import { z } from 'zod'
import { getForm, saveFormDraft } from '@learning-hub/db/repos/forms'
import { FORM_LIMITS, FormError, assertResumeAllowed } from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../guard'
import { errorJson, safeMessage } from '../../../errors'

// The token is optional: when a caller brings none the server issues one, so no
// request has to name a draft it was not given (#3518). A caller that does bring
// one keeps the older contract, including the refusal when the token belongs to
// another form.
const bodySchema = z.object({
  token: z.string().trim().min(16).max(300).optional(),
  answers: z.record(z.string(), z.unknown()),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const { id } = formParams(req)
  const form = getOwnedForm(principal, id)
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
  const saved = saveFormDraft(id, body.token ?? null, body.answers, FORM_LIMITS.draftRetentionDays)
  // A token already bound to another form is refused, not rewritten (#3518),
  // and a save with no token is refused only when no fresh one could be issued.
  if (!saved.ok)
    return saved.reason === 'draft_token_taken'
      ? errorJson({ error: 'That draft token is already in use', code: 'draft_token_taken' }, 409)
      : errorJson(
          { error: 'A draft token could not be issued', code: 'draft_token_unavailable' },
          503,
        )
  return Response.json(
    { saved: true, token: saved.token, retentionDays: FORM_LIMITS.draftRetentionDays },
    { status: 201 },
  )
})
