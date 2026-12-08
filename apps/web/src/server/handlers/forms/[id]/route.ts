/**
 * GET /api/forms/:id — the form definition with its fields, for the builder.
 * PATCH /api/forms/:id — title, settings, the closing rules (FRS-008: switch,
 * date and count are independent) and the scheduled opening moment (SOP-001,
 * spec 14.50: stored as an instant plus the zone the owner stated). DELETE
 * /api/forms/:id — deletes the view only; the confirmation says no rows are
 * deleted (FFM-001 rule 7).
 */
import { z } from 'zod'
import {
  deleteForm,
  getFormInWorkspace,
  listFormFields,
  setOneResponsePer,
  updateForm,
} from '@learning-hub/db/repos/forms'
import {
  assertFormTransition,
  assertSafeRedirectUrl,
  assertWindowOrder,
  DAILY_UPLOAD_CAP_BYTES,
  FormError,
  openingInstantFrom,
  reopenSettings,
} from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { formInScope, formInScopeWithActor, guardFormError, notFound } from '../guard'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const patchSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  description: z.string().max(5000).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
  closesAt: z.string().datetime().nullable().optional(),
  maxResponses: z.number().int().min(1).nullable().optional(),
  /** A stated window per attempt (TMF-001, spec 14.127), whole minutes. */
  timeLimitMinutes: z.number().int().min(1).max(600).nullable().optional(),
  /** ORP-001: one response per respondent. A form column, not a setting. */
  oneResponsePer: z.enum(['off', 'account', 'email']).optional(),
  /**
   * The scheduled opening moment (SOP-001, spec 14.50). The owner sends the
   * reading from their own clock plus the zone they picked, never a bare
   * instant: the server resolves the pair so the stored instant and the shown
   * zone cannot disagree. `null` clears the moment and the form opens on
   * publish again.
   */
  opening: z
    .object({
      wallClock: z.string().trim().min(10).max(20),
      timezone: z.string().trim().min(1).max(64),
    })
    .nullable()
    .optional(),
  /** Explicit owner actions only (FRS-001 rule 1). */
  state: z.enum(['published', 'closed', 'draft']).optional(),
})

const uploadsSettingSchema = z
  .object({
    maxFileBytes: z
      .number()
      .int()
      .min(1)
      .max(15 * 1024 * 1024)
      .optional(),
    maxFiles: z.number().int().min(1).max(25).optional(),
    acceptedMimes: z.array(z.string().min(1).max(100)).min(1).max(20).optional(),
    dailyBytes: z.number().int().min(1).max(DAILY_UPLOAD_CAP_BYTES).optional(),
  })
  .strict()
  .nullable()

export const GET = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.read')
  if (!form) return notFound()
  return Response.json({ form, fields: listFormFields(form.id) })
})

export const PATCH = withRoute(async (req: Request) => {
  const scoped = formInScopeWithActor(req, 'content.edit')
  if (!scoped) return notFound()
  const { form, actor } = scoped
  const id = form.id
  const body = await readJson(req, patchSchema)
  return guardFormError(() => {
    if (body.settings?.redirectUrl) assertSafeRedirectUrl(String(body.settings.redirectUrl))
    // FFM-006: the upload opt-in is stored as plain JSON, so the shape is
    // checked here. `null` turns uploads off. The daily cap can only be
    // lowered below the ceiling (the upload route clamps it as well).
    if (body.settings && 'uploads' in body.settings) {
      const parsed = uploadsSettingSchema.safeParse(body.settings.uploads)
      if (!parsed.success)
        throw new FormError('invalid_settings', 'The upload settings are not valid')
      body.settings.uploads = parsed.data
    }
    const patch: Parameters<typeof updateForm>[1] = {}
    if (body.title !== undefined) patch.title = body.title
    if (body.description !== undefined) patch.description = body.description
    if (body.settings !== undefined) patch.settings = { ...form.settings, ...body.settings }
    if (body.closesAt !== undefined) patch.closesAt = body.closesAt
    if (body.maxResponses !== undefined) patch.maxResponses = body.maxResponses
    if (body.timeLimitMinutes !== undefined) patch.timeLimitMinutes = body.timeLimitMinutes
    // ORP-001 rule 5: turning the limit on never deletes a response, so it is written by the
    // call that says so rather than through the generic patch.
    // SOP-001 rules 1 and 4: the moment keeps its zone, and opening and
    // closing are set independently but never in an order that cannot open.
    if (body.opening !== undefined) {
      if (body.opening === null) {
        patch.opensAt = null
        patch.opensAtTz = null
      } else {
        patch.opensAt = openingInstantFrom(
          body.opening.wallClock,
          body.opening.timezone,
          new Date().toISOString(),
        )
        patch.opensAtTz = body.opening.timezone.trim()
      }
    }
    if (body.state !== undefined) {
      assertFormTransition(form.state, body.state)
      patch.state = body.state
      if (body.state === 'closed') patch.closedReason = 'switch'
      if (body.state === 'published') {
        // FRS-008 rule 5: reopening clears the count, keeps a past date.
        const reopen = reopenSettings(form, new Date().toISOString())
        patch.closedReason = null
        patch.maxResponses = null
        if (reopen.staleDate) patch.closesAt = null
      }
    }
    // Checked last, against what will actually be stored: a reopen that
    // clears a stale closing date (FRS-008 rule 5) must not be refused by a
    // window rule that no longer applies.
    assertWindowOrder(
      patch.opensAt !== undefined ? patch.opensAt : form.opensAt,
      patch.closesAt !== undefined ? patch.closesAt : form.closesAt,
    )
    // The change and its audit row are written in one transaction, so a form that changed always
    // has the row that says who changed it.
    withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      if (body.oneResponsePer !== undefined) setOneResponsePer(id, body.oneResponsePer, db)
      updateForm(id, patch, db)
      appendAuditEvent(db, {
        workspaceId: form.workspaceId,
        actor,
        action: 'form.updated',
        target: id,
        targetTitle: patch.title ?? form.title,
        oldValue: {
          title: form.title,
          state: form.state,
          closesAt: form.closesAt,
          maxResponses: form.maxResponses,
          oneResponsePer: form.oneResponsePer,
        },
        newValue: {
          title: patch.title ?? form.title,
          state: patch.state ?? form.state,
          closesAt: patch.closesAt !== undefined ? patch.closesAt : form.closesAt,
          maxResponses: patch.maxResponses !== undefined ? patch.maxResponses : form.maxResponses,
          oneResponsePer: body.oneResponsePer ?? form.oneResponsePer,
        },
      })
    })
    return Response.json(getFormInWorkspace(id, form.workspaceId))
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const scoped = formInScopeWithActor(req, 'content.delete')
  if (!scoped) return notFound()
  const { form, actor } = scoped
  withTransaction((tx) => {
    const db = tx as unknown as LearningHubDB
    deleteForm(form.id, db)
    appendAuditEvent(db, {
      workspaceId: form.workspaceId,
      actor,
      action: 'form.deleted',
      target: form.id,
      targetTitle: form.title,
      oldValue: { title: form.title, state: form.state, publicId: form.publicId },
      newValue: null,
    })
  })
  return Response.json({ deleted: true, rowsDeleted: 0 })
})
