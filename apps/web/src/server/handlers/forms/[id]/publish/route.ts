/**
 * POST /api/forms/:id/publish — publish (FRS-001 rule 1): an explicit owner
 * action. A broken form cannot be published (FFM-009 rule 7): every field
 * must be healthy against the stored property snapshot. Writes the version
 * (FFM-008 rule 2) and returns the public link.
 */
import {
  getFormInWorkspace,
  listFormFields,
  publishFormVersion,
  updateForm,
} from '@learning-hub/db/repos/forms'
import {
  assertPublishable,
  fieldHealth,
  FormError,
  isPubliclyVisible,
} from '@learning-hub/core/forms'
import type { FormField } from '@learning-hub/core/forms'
import { z } from 'zod'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { guardHostedWrite, publishedPageLevel, recordPublishedPageLevel } from '@/server/plan-guard'
import { safeMessage } from '../../../errors'
import { formScopeFor, notFound } from '../../guard'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({ actorId: z.string().trim().min(1).max(200) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  // A form id is an id-addressed resource, so a caller with no seat in its workspace gets the same
  // answer as one naming a form that does not exist.
  const form = formScopeFor(principal, req)?.form ?? null
  if (!form) return notFound()
  const id = form.id
  const { actorId } = await readJson(req, bodySchema)
  assertClaim(principal, actorId, { required: true })
  const fields = listFormFields(id)
  // SOP-001 rule 5: a form with no fields would publish as an empty page. The broken-field check
  // below cannot catch that, because zero fields has zero broken ones. The core rule is asked
  // here, and its refusal reaches the owner as a 400 through the same FormError mapping the rest
  // of this family uses, rather than a 500.
  try {
    assertPublishable(fields.length)
  } catch (error) {
    if (!(error instanceof FormError)) throw error
    return Response.json({ error: safeMessage(error), code: error.code }, { status: 400 })
  }
  const properties =
    (form.settings as { properties?: { id: string; type: string; deletedAt: number | null }[] })
      .properties ?? []
  const broken = fields
    .filter((f) => fieldHealth(f as unknown as FormField, properties) !== 'ok')
    .map((f) => f.id)
  if (form.state === 'broken' || broken.length > 0)
    return Response.json(
      { error: 'The form has broken fields', brokenFields: broken },
      { status: 400 },
    )
  // A published form is a hosted page that exists (USE-001 rule 8), so it costs one of the plan's
  // published pages. Only a form that is not already served is charged: re-publishing one that is
  // already live does not consume a quota, and the check runs before the version row is written so a
  // refusal leaves the form exactly as it was.
  if (form.publicId === null || !isPubliclyVisible(form.state)) {
    guardHostedWrite({
      workspaceId: form.workspaceId,
      limitKey: 'published_pages',
      usage: publishedPageLevel(form.workspaceId, Date.now()),
      pending: 1,
      now: new Date().toISOString(),
    })
  }
  publishFormVersion(id, actorId)
  if (form.state !== 'published') updateForm(id, { state: 'published', closedReason: null })
  recordPublishedPageLevel(form.workspaceId, Date.now())
  const updated = getFormInWorkspace(id, form.workspaceId)!
  return Response.json({ publicId: updated.publicId, state: updated.state })
})
