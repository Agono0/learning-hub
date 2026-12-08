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
import type { PropertyType } from '@learning-hub/core/databases/types'
import { formInScopeWithActor, guardFormError, notFound } from '../../guard'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit'],
} as const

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
  const scoped = formInScopeWithActor(req, 'content.edit')
  if (!scoped) return notFound()
  const { form, actor } = scoped
  const id = form.id
  const body = await readJson(req, addSchema)
  return guardFormError(() => {
    const fields = listFormFields(id)
    const limit = limitReached(fields as never, 0)
    if (limit)
      return Response.json(
        {
          // The sentence stays for the logs and for a client that reads only `error`. The code and
          // the limit the check applied travel beside it, so a screen can name the number without
          // repeating a limit of its own (#3946, FFM-009 rule 2).
          error: `The form has reached the ${limit} limit`,
          code: 'form_limit',
          detail: { params: { what: limit, max: FORM_LIMITS[limit as keyof typeof FORM_LIMITS] } },
        },
        { status: 400 },
      )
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
    const field = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const created = addFormField(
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
        db,
      )
      appendAuditEvent(db, {
        workspaceId: form.workspaceId,
        actor,
        action: 'form.field.added',
        target: created.id,
        targetTitle: form.title,
        oldValue: null,
        newValue: {
          formId: id,
          label: created.label,
          propertyType: created.propertyType,
          position: created.position,
        },
      })
      return created
    })
    return Response.json(field, { status: 201 })
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const scoped = formInScopeWithActor(req, 'content.delete')
  if (!scoped) return notFound()
  const { form, actor } = scoped
  const { fieldId } = readQuery(req, z.object({ fieldId: z.string().trim().min(1).max(100) }))
  // The field id travels in the query and the repo takes it alone, so it is proved to belong to the
  // form the request named before the delete runs.
  const field = getFormField(fieldId)
  if (!field || field.formId !== form.id) return notFound()
  withTransaction((tx) => {
    const db = tx as unknown as LearningHubDB
    deleteFormField(fieldId, db)
    appendAuditEvent(db, {
      workspaceId: form.workspaceId,
      actor,
      action: 'form.field.deleted',
      target: fieldId,
      targetTitle: form.title,
      oldValue: { formId: form.id, label: field.label, propertyType: field.propertyType },
      newValue: null,
    })
  })
  return Response.json({ deleted: true })
})
