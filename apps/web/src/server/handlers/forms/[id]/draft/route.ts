/**
 * POST /api/forms/:id/draft — save a draft for save-and-resume (FFM-004):
 * the answers live server-side for the stated period and the server issues the
 * token; the browser keeps it and sends it back (rule 4). A caller that brings a
 * token may only bring one a previous save answered with: one the server never
 * issued is refused (#3518 item 2), and so is one bound to another form.
 * POST /api/forms/draft resumes a draft, with the token in the body: a token in a
 * path segment would reach access logs and referrer headers, so the
 * read never takes one from the URL.
 */
import { z } from 'zod'
import { saveFormDraft } from '@learning-hub/db/repos/forms'
import { FORM_LIMITS, FormError, assertResumeAllowed } from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { formInScope, notFound } from '../../guard'
import { errorJson, safeMessage } from '../../../errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.create',
} as const

// The token is optional: when a caller brings none the server issues one, so no
// request has to name a draft it was not given (#3518). A caller that does bring
// one is resuming, so that token must already name a row; one the server never
// issued is refused rather than stored (#3518 item 2), and one bound to another
// form is refused too.
const bodySchema = z.object({
  token: z.string().trim().min(16).max(300).optional(),
  answers: z.record(z.string(), z.unknown()),
})

export const POST = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.create')
  if (!form) return notFound()
  const id = form.id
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
    return errorJson(
      {
        error:
          saved.reason === 'draft_token_taken'
            ? 'That draft token is already in use'
            : saved.reason === 'draft_token_unknown'
              ? 'That draft token was not issued for this form'
              : 'A draft token could not be issued',
        code: saved.reason,
      },
      saved.reason === 'draft_token_unavailable' ? 503 : 409,
    )
  return Response.json(
    { saved: true, token: saved.token, retentionDays: FORM_LIMITS.draftRetentionDays },
    { status: 201 },
  )
})
