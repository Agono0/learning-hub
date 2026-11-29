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
import { z } from 'zod'
import {
  countAbuseEvent,
  countSubmissions,
  deleteFormDraft,
  getFormByPublicId,
  latestFormVersionId,
  listFormFields,
  mirrorSubmissionToDatabase,
  recordSubmission,
  updateForm,
} from '@learning-hub/db'
import { closureStatus, validateSubmission } from '@learning-hub/core/forms'
import type { FormField } from '@learning-hub/core/forms'
import type { DatabaseProperty } from '@learning-hub/core/databases/types'
import { readJson, withRoute } from '@/lib/api'
import { notFound, publicIdParam } from '../../../forms/guard'

const bodySchema = z.object({
  answers: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().trim().min(8).max(200).optional(),
  /** Draft resume (FFM-004 rule 6): submitting deletes the draft. */
  draftToken: z.string().max(300).optional(),
  /** Anonymous by default; present only on signed-in forms (FRS-006). */
  submitterAccountId: z.string().max(200).nullable().optional(),
  /** The honeypot (FRS-005 rule 1): invisible to people, filled by bots. */
  _hp: z.string().max(200).optional(),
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

  // FRS-008: a closed form accepts nothing (rule 4); a count close races
  // are settled by the accepted count at write time (rule 6).
  const closure = closureStatus(form as never, countSubmissions(form.id), new Date().toISOString())
  if (!closure.open) {
    if (form.state !== 'closed' && closure.reason)
      updateForm(form.id, { state: 'closed', closedReason: closure.reason })
    return Response.json(
      { error: 'This form is closed', reason: closure.reason ?? 'switch' },
      { status: 410 },
    )
  }

  const settings = form.settings as { properties?: DatabaseProperty[]; identity?: string }
  const fields = listFormFields(form.id) as unknown as FormField[]
  const result = validateSubmission(fields, settings.properties ?? [], body.answers)
  if (!result.ok) {
    countAbuseEvent(form.id, 'validation', today())
    return Response.json(
      { ok: false, errors: result.errors, formError: result.formError },
      { status: 400 },
    )
  }

  const outcome = recordSubmission({
    formId: form.id,
    // FFM-008 rule 3: the submission records the version it was made against.
    formVersionId: latestFormVersionId(form.id),
    databaseId: form.databaseId,
    values: result.values,
    idempotencyKey: body.idempotencyKey,
    // FRS-006 rule 3: an anonymous submission records no account id.
    submitterAccountId:
      settings.identity === 'signed-in' ? (body.submitterAccountId ?? null) : null,
  })
  if (outcome.kind === 'conflict')
    return Response.json(
      { error: 'This submission conflicts with an earlier one' },
      { status: 409 },
    )
  if (body.draftToken) deleteFormDraft(body.draftToken)
  // Second write: a real database row via the row store (best effort, the
  // response record above is already safe).
  if (outcome.kind === 'created')
    mirrorSubmissionToDatabase(form.id, form.databaseId, result.values)
  const submission = outcome.submission
  return Response.json(
    {
      ok: true,
      duplicate: outcome.kind === 'duplicate',
      reference: submission.id,
      submittedAt: submission.createdAt,
      token: outcome.kind === 'created' ? outcome.token : undefined,
    },
    { status: outcome.kind === 'created' ? 201 : 200 },
  )
})
