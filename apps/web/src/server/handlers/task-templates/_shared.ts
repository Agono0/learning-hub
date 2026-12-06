/**
 * Helpers shared by the task-template handlers (spec 19.6, PLN-151) — not a route (no HTTP method
 * exports; the hub-registry walker only picks up `route.ts`).
 *
 * One place maps the two domain errors onto HTTP, so every template route answers the same way:
 *
 * - a template that breaks a limit → 400 with `code: 'template-invalid'` and `issues[]`, each
 *   naming the field and the limit (rule 7: an unknown field is refused, not dropped);
 * - an apply with an unfilled placeholder → 400 with `code: 'template-placeholder-missing'`,
 *   `field: 'values'` and `missing[]`, because the form points at those fields (rule 2);
 * - a template id that is not a row → 404 with `code: 'template-not-found'`.
 */
import { z } from 'zod'
import {
  TaskTemplateFillError,
  TaskTemplateValidationError,
} from '@learning-hub/db/repos/task-templates'
import { errorJson } from '../errors'

/** Route context for `[id]` handlers (Next passes params as a Promise). */
export type TemplateIdContext = { params: Promise<{ id: string }> }

/** The positive integer `:id` of a route, or null when it is not one. */
export async function templateId(ctx: TemplateIdContext): Promise<number | null> {
  const id = Number((await ctx.params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}

/** The body of an apply: one value per placeholder, keyed by the placeholder's name. */
export const applyValuesSchema = z.strictObject({
  values: z.record(z.string().max(500), z.string().max(500)).default({}),
})

/** Map a template-domain error onto a JSON response, or rethrow it for `withRoute`. */
export function templateErrorResponse(err: unknown): Response {
  if (err instanceof TaskTemplateFillError) {
    return errorJson(
      {
        error: err.message,
        code: 'template-placeholder-missing',
        detail: { field: 'values', missing: err.missing },
      },
      400,
    )
  }
  if (err instanceof TaskTemplateValidationError) {
    return errorJson(
      { error: err.message, code: 'template-invalid', detail: { issues: err.issues } },
      400,
    )
  }
  if (err instanceof z.ZodError) {
    return errorJson(
      {
        error: 'The template body is not valid.',
        code: 'template-invalid',
        detail: {
          issues: err.issues.map((issue) => ({
            field: issue.path.map(String).join('.') || 'template',
            message: issue.message,
          })),
        },
      },
      400,
    )
  }
  throw err
}

/** A template id that names no row. */
export function templateNotFound(): Response {
  return errorJson({ error: 'No template with that id.', code: 'template-not-found' }, 404)
}
