/**
 * PATCH /api/forms/:id/fields/:fieldId — edit a field's label, help,
 * required flag, read-only flag and rules (FFM-002). The same picker rules
 * as adding run on the merged result, so an edit can never store what an add
 * would refuse. The property link and type are not editable.
 */
import { z } from 'zod'
import { getFormField, listFormFields, updateFormField } from '@learning-hub/db/repos/forms'
import {
  assertValidCondition,
  assertValidField,
  FORM_LIMITS,
  FormError,
} from '@learning-hub/core/forms'
import type { PropertyType } from '@learning-hub/core/databases/types'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, guardFormError, notFound, segmentAfter } from '../../../guard'

const patchSchema = z
  .object({
    label: z.string().trim().min(1).max(FORM_LIMITS.labelChars).optional(),
    help: z.string().max(FORM_LIMITS.helpChars).optional(),
    required: z.boolean().optional(),
    readOnly: z.boolean().optional(),
    rules: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const field = getFormField(segmentAfter(req, 'fields'))
  if (!field || field.formId !== id) return notFound()
  const body = await readJson(req, patchSchema)
  return guardFormError(() => {
    if (Object.keys(body).length === 0)
      throw new FormError('empty_patch', 'Send at least one field property to change')
    const merged = {
      propertyType: field.propertyType as PropertyType,
      label: body.label ?? field.label,
      help: body.help ?? field.help,
      required: body.required ?? field.required,
      readOnly: body.readOnly ?? field.readOnly,
      rules: (body.rules ?? field.rules) as never,
    }
    assertValidField(merged)
    const visibleWhen = (merged.rules as { visibleWhen?: unknown }).visibleWhen
    if (visibleWhen) {
      assertValidCondition(
        field.id,
        visibleWhen as never,
        // The field's own place in the order decides what it may depend on.
        listFormFields(id).map((f) => ({
          id: f.id,
          rules: (f.id === field.id ? merged.rules : f.rules) as never,
        })),
      )
    }
    return Response.json(updateFormField(field.id, body))
  })
})
