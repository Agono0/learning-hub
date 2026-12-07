/**
 * POST /api/forms/:id/fields — add a field (FFM-002): the picker rules run
 * here (unwritable types refused, read-only never required, per-type rules)
 * plus the builder limits (FFM-009 rule 2: the limit is named). DELETE
 * removes one field by id.
 */
import { z } from 'zod'
import {
  addFormField,
  deleteFormField,
  getFormField,
  listFormFields,
} from '@learning-hub/db/repos/forms'
import {
  assertValidCondition,
  assertValidField,
  limitReached,
  FORM_LIMITS,
} from '@learning-hub/core/forms'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import type { PropertyType } from '@learning-hub/core/databases/types'
import { formParams, getOwnedForm, guardFormError, notFound } from '../../guard'

const addSchema = z.object({
  propertyId: z.string().trim().min(1).max(100),
  propertyType: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(FORM_LIMITS.labelChars),
  help: z.string().max(FORM_LIMITS.helpChars).default(''),
  required: z.boolean().default(false),
  readOnly: z.boolean().default(false),
  sectionId: z.string().max(100).nullable().default(null),
  defaultValue: z.unknown().nullish(),
  rules: z.record(z.string(), z.unknown()).default({}),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = formParams(req)
  const form = getOwnedForm(principal, id)
  if (!form) return notFound()
  const body = await readJson(req, addSchema)
  return guardFormError(() => {
    const fields = listFormFields(id)
    const limit = limitReached(fields as never, 0)
    if (limit)
      return Response.json({ error: `The form has reached the ${limit} limit` }, { status: 400 })
    assertValidField({
      ...body,
      propertyType: body.propertyType as PropertyType,
      rules: body.rules as never,
    })
    if (body.rules.visibleWhen)
      assertValidCondition(
        'new',
        body.rules.visibleWhen as never,
        fields.map((f) => ({ id: f.id, rules: f.rules as never })),
      )
    const field = addFormField(
      id,
      {
        propertyId: body.propertyId,
        propertyType: body.propertyType,
        label: body.label,
        help: body.help,
        required: body.required,
        readOnly: body.readOnly,
        position: fields.length,
        sectionId: body.sectionId,
        defaultValue: body.defaultValue ?? null,
        rules: body.rules,
      },
      undefined,
    )
    return Response.json(field, { status: 201 })
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const { fieldId } = readQuery(req, z.object({ fieldId: z.string().trim().min(1).max(100) }))
  const field = getFormField(fieldId)
  if (!field || field.formId !== id) return notFound()
  deleteFormField(fieldId)
  return Response.json({ deleted: true })
})
