/**
 * GET /api/forms/submission/:token — the submitter's own confirmation
 * (FRS-009 rules 1 and 2): the reference, the time and their own answers,
 * never another response (FRM-008). PATCH edits inside the owner's window
 * when enabled (rules 3 to 5): off by default, the window is named on
 * refusal, and the edit re-validates like a new submission.
 */
import { z } from 'zod'
import { editSubmission, getForm, getSubmissionByToken, listFormFields } from '@learning-hub/db'
import { validateSubmission } from '@learning-hub/core/forms'
import type { FormField } from '@learning-hub/core/forms'
import type { DatabaseProperty } from '@learning-hub/core/databases/types'
import { readJson, withRoute } from '@/lib/api'
import { notFound, tokenParam } from '../../guard'

const patchSchema = z.object({ answers: z.record(z.string(), z.unknown()) })

const noCache = { 'x-robots-tag': 'noindex', 'cache-control': 'no-store' }

export const GET = withRoute(
  async (req: Request) => {
    const submission = getSubmissionByToken(tokenParam(req), new Date().toISOString())
    if (!submission) return notFound()
    return Response.json(
      {
        reference: submission.id,
        submittedAt: submission.createdAt,
        editedAt: submission.editedAt,
        values: submission.values,
      },
      { headers: noCache },
    )
  },
  { access: 'public' },
)

export const PATCH = withRoute(
  async (req: Request) => {
    const now = new Date()
    const submission = getSubmissionByToken(tokenParam(req), now.toISOString())
    if (!submission) return notFound()
    const form = getForm(submission.formId)
    if (!form) return notFound()
    const settings = form.settings as {
      allowEdit?: boolean
      editWindowMinutes?: number
      properties?: DatabaseProperty[]
    }
    // Rule 3: editing is off unless the owner enables it.
    if (!settings.allowEdit)
      return Response.json({ error: 'This form does not allow edits' }, { status: 403 })
    const windowMinutes = settings.editWindowMinutes ?? 15
    const deadline = new Date(new Date(submission.createdAt).getTime() + windowMinutes * 60_000)
    // Rule 4: an edit after the window is refused with the window named.
    if (now > deadline)
      return Response.json(
        { error: `The ${windowMinutes}-minute edit window has closed` },
        { status: 403 },
      )
    const body = await readJson(req, patchSchema)
    // Rule 5: an edit that would make the submission invalid is refused.
    const fields = listFormFields(form.id) as unknown as FormField[]
    const result = validateSubmission(fields, settings.properties ?? [], body.answers)
    if (!result.ok)
      return Response.json(
        { ok: false, errors: result.errors, formError: result.formError },
        { status: 400 },
      )
    // Rule 6: the edit is recorded with both versions for the owner.
    editSubmission(submission.id, result.values)
    return Response.json({ ok: true, editedAt: new Date().toISOString() })
  },
  { access: 'public' },
)
