/**
 * POST /api/f/:publicId/submit — accept a submission (FFM-003, FRS-004/005).
 *
 * Order of checks: the form must be open (FRS-008), the honeypot must be
 * empty (FRS-005 rule 1: a filled honeypot is refused with a generic
 * message and counted, rule 6), then the shared validator runs (FFM-003
 * rule 7: the same function the browser runs). A failure writes no row
 * (rule 10). A duplicate idempotency key returns the original confirmation
 * (FRS-004 rule 2). The answer is the reference, the time and the
 * submission token — never another response (FRM-008, FRS-009 rule 1).
 */
import '../public-form-lane-catalogs'
import { z } from 'zod'
import {
  countAbuseEvent,
  getAttempt,
  markAttemptSubmitted,
  createStoredExecutor,
  dispatchFormSubmission,
  claimUploads,
  countSubmissions,
  findResponseByIdentity,
  findStagedUploads,
  deleteFormDraft,
  getFormByPublicId,
  latestFormVersionId,
  listFormFields,
  mirrorSubmissionToDatabase,
  recordResponseIdentity,
  recordSubmission,
  updateForm,
  workspaceRunQuota,
} from '@learning-hub/db'
import {
  attemptState,
  bodyKey,
  identityKey,
  identityVerdict,
  issueChallenge,
  parseOneResponseMode,
  formPhase,
  prefillMarks,
  submittedBy as sentBy,
  validateSubmission,
  verifyChallenge,
} from '@learning-hub/core/forms'
import type { FormField } from '@learning-hub/core/forms'
import type { DatabaseProperty } from '@learning-hub/core/databases/types'
import { readJson, withRoute } from '@/lib/api'
import {
  clientHashOf,
  notFound,
  publicIdParam,
  rateSecret,
  rateTracker,
} from '../../../forms/guard'

const bodySchema = z.object({
  answers: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().trim().min(8).max(200).optional(),
  /** Draft resume (FFM-004 rule 6): submitting deletes the draft. */
  draftToken: z.string().max(300).optional(),
  /** Anonymous by default; present only on signed-in forms (FRS-006). */
  submitterAccountId: z.string().max(200).nullable().optional(),
  /** The honeypot (FRS-005 rule 1): invisible to people, filled by bots. */
  _hp: z.string().max(200).optional(),
  /** A solved challenge (FRS-005 rule 4): the issued challenge and its answer. */
  challenge: z
    .object({
      nonce: z.string().max(100),
      expires: z.number(),
      bits: z.number(),
      mac: z.string().max(100),
    })
    .optional(),
  solution: z.string().max(100).optional(),
  /** The timed attempt this submission belongs to (TMF-001 rule 2). */
  attemptToken: z.string().max(200).optional(),
  /** Staged uploads to attach (FFM-006); any bad id refuses the whole submission. */
  uploadIds: z.array(z.string().max(100)).max(25).optional(),
  /** FPF-002 rule 3: what the link filled, sent back only to compare with the
   * final answers. Used for the marks and never stored. */
  prefillOriginals: z.record(z.string(), z.unknown()).optional(),
  /**
   * EMB-004 rule 2: a single-question embed answers one question. The id names
   * that question, validation is narrowed to it, and the stored response
   * carries the partial marker so analytics can count it apart. Set by the
   * server-side plain post from the URL it rendered, never by the page itself.
   */
  partialOnly: z.string().max(100).optional(),
})

const today = () => new Date().toISOString().slice(0, 10)

export const POST = withRoute(async (req: Request) => {
  const form = getFormByPublicId(publicIdParam(req))
  if (!form || form.state === 'draft' || form.state === 'broken') return notFound()
  const body = await readJson(req, bodySchema)

  // FRS-005 rules 1 and 6: refused and counted, with a generic message that
  // never names the check.
  if (body._hp) {
    countAbuseEvent(form.id, 'honeypot', today())
    return Response.json({ error: 'The submission could not be accepted' }, { status: 400 })
  }

  // SOP-001 rule 2 and FRS-008, decided in one place and shared with the
  // public read: a scheduled form refuses before its moment and never becomes
  // closed, because it opens by itself when the moment arrives. A closed form
  // accepts nothing (rule 4); count-close races are settled by the accepted
  // count at write time (rule 6).
  const phase = formPhase(form as never, countSubmissions(form.id), new Date().toISOString())
  if (phase.phase === 'scheduled')
    return Response.json(
      { error: 'This form has not opened yet', code: 'not_open', opensAt: form.opensAt },
      { status: 409 },
    )
  if (phase.phase === 'closed') {
    if (form.state !== 'closed' && phase.reason)
      updateForm(form.id, { state: 'closed', closedReason: phase.reason })
    return Response.json(
      { error: 'This form is closed', reason: phase.reason ?? 'switch' },
      { status: 410 },
    )
  }

  // ORP-001: one response per respondent, checked before anything is written.
  // The closure check above ran first, so a closed form's message wins over
  // "you already answered" (rule 4). A second attempt hears the fact and
  // nothing else: no copy of the old answers goes back at this door (rule 2).
  const oneResponsePer = parseOneResponseMode((form as { oneResponsePer?: string }).oneResponsePer)
  // `account` is the strength this path can honour today: the surface carries
  // the signed-in account. `email` needs the verification link, so an attempt
  // without a proven identity is refused as needing one rather than accepted
  // unrecorded.
  // The verified address of an email-mode form lives in the form's settings
  // until the verification flow stores it per attempt.
  const formSettings = form.settings as { verifiedRespondentEmail?: string | null }
  const respondentIdentity =
    oneResponsePer === 'account'
      ? (body.submitterAccountId ?? null)
      : oneResponsePer === 'email'
        ? (formSettings.verifiedRespondentEmail ?? null)
        : null
  const identityVerdictResult = identityVerdict({
    mode: oneResponsePer,
    identity: respondentIdentity,
    alreadyAnswered:
      oneResponsePer === 'off' || !respondentIdentity
        ? false
        : findResponseByIdentity(form.id, identityKey(oneResponsePer, respondentIdentity)) !== null,
  })
  if (identityVerdictResult.kind === 'refuse_identity_required')
    return Response.json(
      { error: 'This form accepts one response per respondent', reason: 'identity_required' },
      { status: 401 },
    )
  if (identityVerdictResult.kind === 'refuse_already_answered')
    return Response.json(
      { error: 'You have already answered this form', reason: 'already_answered' },
      { status: 409 },
    )

  // FRS-005 rules 2 to 6 and 10: per-link and per-client limits, a duplicate
  // burst rule, and a local challenge offered BEFORE the hard limit. Generic
  // refusals never name the check. An idempotent retry (FRS-004) carries its
  // own dedupe, so it gets a unique body hash and is never a "duplicate".
  const now = Date.now()
  const solved =
    body.challenge && body.solution
      ? verifyChallenge(rateSecret, form.id, body.challenge, body.solution, now)
      : false
  const decision = rateTracker.check(
    form.id,
    clientHashOf(req),
    body.idempotencyKey ? globalThis.crypto.randomUUID() : bodyKey(body.answers),
    now,
    { challengeSolved: solved },
  )
  if (decision === 'challenge') {
    const challenge = issueChallenge(rateSecret, form.id, now, globalThis.crypto.randomUUID())
    return Response.json(
      {
        error: 'Please complete the quick check and send again',
        challenge,
        // The browser transport keeps only `detail` of an error body, so the
        // challenge travels there too (the same object under both keys).
        detail: { challenge },
      },
      { status: 429 },
    )
  }
  if (decision !== 'allow') {
    countAbuseEvent(form.id, decision === 'refuse_duplicate' ? 'duplicate' : 'rate', today())
    return Response.json({ error: 'The submission could not be accepted' }, { status: 429 })
  }

  // FFM-006 rule 7: any file that is not a staged upload of this form refuses
  // the whole submission, so no partial row is written.
  const uploadIds = body.uploadIds ?? []
  if (uploadIds.length > 0 && findStagedUploads(form.id, uploadIds).length !== uploadIds.length)
    return Response.json({ error: 'A file could not be accepted' }, { status: 400 })

  const settings = form.settings as { properties?: DatabaseProperty[]; identity?: string }
  const fields = listFormFields(form.id) as unknown as FormField[]
  // EMB-004 rules 1 and 3: a single-question answer validates only its own
  // question, and the required questions it never asked are not enforced.
  // The body may carry no other question's answer, so the narrowed validation
  // cannot be widened from outside.
  let asked = fields
  if (body.partialOnly) {
    const only = fields.find((field) => field.id === body.partialOnly)
    if (!only)
      return Response.json({ error: 'This question is no longer on the form' }, { status: 410 })
    if (Object.keys(body.answers).some((key) => key !== only.id))
      return Response.json({ error: 'This answer does not match the question' }, { status: 400 })
    asked = [only]
  }
  const result = validateSubmission(asked, settings.properties ?? [], body.answers)
  if (!result.ok) {
    countAbuseEvent(form.id, 'validation', today())
    return Response.json(
      {
        ok: false,
        error: 'Some answers need attention',
        errors: result.errors,
        formError: result.formError,
        // Same reason as the challenge: the transport surfaces `detail`.
        detail: { errors: result.errors, formError: result.formError },
      },
      { status: 400 },
    )
  }

  // TMF-001 rules 2 to 4: a timed attempt's clock is read from the record, and
  // the response is marked as a timeout when the clock got there first. The
  // attempt is spent only once the row exists, so a validation error never
  // costs the respondent their window.
  let timing: {
    startedAt: string
    submittedBy: 'person' | 'timeout'
    extensionMinutes: number
  } | null = null
  if (body.attemptToken) {
    const attempt = getAttempt(body.attemptToken)
    // TMF-001 rule 2: the token belongs to the attempt it was issued for. An attempt started on
    // another form is not this form's clock, and reading it here would stamp this form's row with
    // a window somebody else's form granted. A token for another form is refused exactly as an
    // unknown or spent one is - same status, same body - so the answer never says which half of
    // the pair was wrong.
    if (!attempt || attempt.formId !== form.id)
      return Response.json(
        { error: 'This attempt is no longer open', code: 'attempt_spent' },
        { status: 409 },
      )
    const state = attemptState(
      {
        minutes: attempt.minutes,
        startedAt: attempt.startedAt,
        extensionMinutes: attempt.extensionMinutes,
      },
      new Date().toISOString(),
    )
    timing = {
      startedAt: attempt.startedAt,
      submittedBy: sentBy(state),
      extensionMinutes: attempt.extensionMinutes,
    }
  }

  const outcome = recordSubmission({
    formId: form.id,
    // FFM-008 rule 3: the submission records the version it was made against.
    formVersionId: latestFormVersionId(form.id),
    databaseId: form.databaseId,
    values: result.values,
    // The marker lives on the row, because analytics reads rows, not requests.
    partial: Boolean(body.partialOnly),
    idempotencyKey: body.idempotencyKey,
    // FRS-006 rule 3: an anonymous submission records no account id.
    submitterAccountId:
      settings.identity === 'signed-in' ? (body.submitterAccountId ?? null) : null,
    startedAt: timing?.startedAt ?? null,
    submittedBy: timing?.submittedBy ?? null,
    extensionMinutes: timing?.extensionMinutes ?? null,
    // FPF-002 rules 3 and 6: marks only, computed from the same rules the page used.
    prefill: prefillMarks(
      fields.map((f) => ({
        id: f.id,
        propertyType: f.propertyType,
        readOnly: f.readOnly,
        rules: f.rules,
        optionIds: (
          settings.properties?.find((p) => p.id === f.propertyId)?.config?.options ?? []
        ).map((o) => o.id),
      })),
      body.prefillOriginals ?? {},
      result.values,
    ),
  })
  if (body.attemptToken && outcome.kind === 'created')
    markAttemptSubmitted(body.attemptToken, new Date().toISOString())
  if (outcome.kind === 'conflict')
    return Response.json(
      { error: 'This submission conflicts with an earlier one' },
      { status: 409 },
    )
  if (outcome.kind === 'created' && respondentIdentity)
    // Only a written response claims the identity, so a refused or failed
    // submit never locks the respondent out of their one chance.
    recordResponseIdentity(
      form.id,
      identityKey(oneResponsePer, respondentIdentity),
      outcome.submission.id,
    )
  if (body.draftToken) deleteFormDraft(body.draftToken, form.id)
  if (outcome.kind === 'created' && uploadIds.length > 0)
    claimUploads(outcome.submission.id, uploadIds)
  // Second write: a real database row via the row store (best effort, the
  // response record above is already safe). A single-question answer is not a
  // row of the database: it answered one question and left the rest blank, so
  // it stays in the response inbox and never becomes a half-empty record.
  if (outcome.kind === 'created' && !body.partialOnly)
    mirrorSubmissionToDatabase(form.id, form.databaseId, result.values)
  // AUE-002's form trigger: a recorded response fires the workspace's matching
  // form-submission rules. Best effort like the mirror above: a rule's failure
  // lives in its own run record, never in the respondent's confirmation. A
  // duplicate submission fires nothing (FRS-004 rule 2 already answered it).
  if (outcome.kind === 'created') {
    try {
      await dispatchFormSubmission(
        {
          formId: form.id,
          workspaceId: form.workspaceId,
          submission: {
            id: outcome.submission.id,
            createdAt: outcome.submission.createdAt,
            values: result.values,
            // EMB-004 rule 2: the event says a single question was answered,
            // so a rule that wants a whole response can skip it.
            partial: Boolean(body.partialOnly),
          },
        },
        { executor: createStoredExecutor(), runQuota: workspaceRunQuota },
      )
    } catch {
      // The dispatch is best effort; the submission is already safe.
    }
  }
  const submission = outcome.submission
  return Response.json(
    {
      ok: true,
      duplicate: outcome.kind === 'duplicate',
      reference: submission.id,
      submittedAt: submission.createdAt,
      // TMF-001 rule 4: the page tells a respondent when the clock, not the
      // person, sent the answers they had written.
      submittedBy: outcome.submission.submittedBy ?? null,
      token: outcome.kind === 'created' ? outcome.token : undefined,
    },
    { status: outcome.kind === 'created' ? 201 : 200 },
  )
})
