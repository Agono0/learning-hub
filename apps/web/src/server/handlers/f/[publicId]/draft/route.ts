/**
 * POST /api/f/:publicId/draft — save a respondent's answers on a published form (FFM-004, #7700).
 *
 * The owner's save (`POST /api/forms/:id/draft`) is this write behind a seat. A respondent has no
 * seat and no session, so the published form's id is the address, and the token the save answers
 * with is the only handle that reads the answers back (`POST /api/forms/draft`). The token is
 * issued here, stored hashed, and bound to this form by `saveFormDraft`: the same token sent for
 * another form is refused rather than rewriting that form's answers (#3518 item 3), and a token
 * this route never issued is refused instead of stored, so the caller never chooses the
 * credential that reads the answers back (#3518 item 2).
 *
 * A timed form refuses save and resume outright (TMF-001 rule 6, `l7.forms.timed.no.resume`): a
 * draft that outlives its clock is a way around the clock. A closed or unopened form answers the
 * way its submit path does, and a draft or unknown link answers not-found, so a probe learns
 * nothing about a form it cannot already see.
 */
import '../public-form-lane-catalogs'
import { z } from 'zod'
import {
  countAbuseEvent,
  countSubmissions,
  getFormByPublicId,
  saveFormDraft,
} from '@learning-hub/db/repos/forms'
import { FORM_LIMITS, FormError, assertResumeAllowed, closureStatus } from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { clientHashOf, notFound, publicIdParam, rateTracker } from '../../../forms/guard'
import { publicPhaseOf } from '../plain/questions'
import { safeMessage } from '../../../errors'

export const access = { public: true, scope: 'possession' } as const

const publicHeaders = {
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex',
  'cache-control': 'no-store',
}

const bodySchema = z.object({
  /**
   * The token a previous save answered with. A save that brings none is issued a fresh one; a
   * save that brings a token this route never issued is refused (#3518 item 2).
   */
  token: z.string().trim().min(16).max(300).optional(),
  answers: z.record(z.string(), z.unknown()),
})

export const POST = withRoute(async (req: Request) => {
  const form = getFormByPublicId(publicIdParam(req))
  if (!form || (form.state !== 'published' && form.state !== 'closed')) return notFound()
  // A form that has not opened yet answers like an unknown link, the same as the start route.
  if (publicPhaseOf(form) === 'scheduled') return notFound()
  // A public write that stores a row, so it has the same ceiling as submit, upload and start. Its
  // own key: a respondent who saves often must not spend the submission budget doing it.
  if (
    rateTracker.check(`draft:${form.id}`, clientHashOf(req), `${Math.random()}`, Date.now()) !==
    'allow'
  ) {
    countAbuseEvent(form.id, 'rate', new Date().toISOString().slice(0, 10))
    return Response.json(
      { error: 'The draft could not be saved', code: 'rate_limited' },
      { status: 429, headers: publicHeaders },
    )
  }
  try {
    assertResumeAllowed(form.timeLimitMinutes !== null)
  } catch (error) {
    // The refusal carries the rule's own reason and code, through the error envelope, so a message
    // can never hand a token or a session id back to the caller.
    if (error instanceof FormError)
      return Response.json(
        { error: safeMessage(error), code: error.code },
        { status: 409, headers: publicHeaders },
      )
    throw error
  }
  const closure = closureStatus(form as never, countSubmissions(form.id), new Date().toISOString())
  if (!closure.open)
    return Response.json(
      { error: 'This form is not accepting responses', code: 'not_open' },
      { status: 409, headers: publicHeaders },
    )
  const body = await readJson(req, bodySchema)
  const saved = saveFormDraft(
    form.id,
    body.token ?? null,
    body.answers,
    FORM_LIMITS.draftRetentionDays,
  )
  if (!saved.ok)
    return Response.json(
      {
        error:
          saved.reason === 'draft_token_taken'
            ? 'That draft token is already in use'
            : saved.reason === 'draft_token_unknown'
              ? 'That draft token was not issued for this form'
              : 'A draft token could not be issued',
        code: saved.reason,
      },
      { status: saved.reason === 'draft_token_unavailable' ? 503 : 409, headers: publicHeaders },
    )
  return Response.json(
    { saved: true, token: saved.token, retentionDays: FORM_LIMITS.draftRetentionDays },
    { status: 201, headers: publicHeaders },
  )
})
