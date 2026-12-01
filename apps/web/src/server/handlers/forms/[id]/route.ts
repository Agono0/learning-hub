/**
 * GET /api/forms/:id — the form definition with its fields, for the builder.
 * PATCH /api/forms/:id — title, settings and the closing rules (FRS-008:
 * switch, date and count are independent). DELETE /api/forms/:id — deletes
 * the view only; the confirmation says no rows are deleted (FFM-001 rule 7).
 */
import { z } from 'zod'
import { deleteForm, getForm, listFormFields, updateForm } from '@learning-hub/db'
import {
  assertFormTransition,
  assertSafeRedirectUrl,
  DAILY_UPLOAD_CAP_BYTES,
  FormError,
  reopenSettings,
} from '@learning-hub/core/forms'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, guardFormError, notFound } from '../guard'

const patchSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  description: z.string().max(5000).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
  closesAt: z.string().datetime().nullable().optional(),
  maxResponses: z.number().int().min(1).nullable().optional(),
  /** A stated window per attempt (TMF-001, spec 14.127), whole minutes. */
  timeLimitMinutes: z.number().int().min(1).max(600).nullable().optional(),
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
  requirePrincipal(req)
  const { id } = formParams(req)
  const form = getForm(id)
  if (!form) return notFound()
  return Response.json({ form, fields: listFormFields(id) })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  const form = getForm(id)
  if (!form) return notFound()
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
    updateForm(id, patch)
    return Response.json(getForm(id))
  })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { id } = formParams(req)
  if (!getForm(id)) return notFound()
  deleteForm(id)
  return Response.json({ deleted: true, rowsDeleted: 0 })
})
