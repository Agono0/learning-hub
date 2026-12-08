/**
 * Task-template handlers (spec 19.6, PLN-151) — one template: read, edit, delete.
 *
 * GET    /api/task-templates/[id] — the template (404 when it is not one).
 * PATCH  /api/task-templates/[id] — replace its fields. The body is the whole shape, not a patch:
 *          a partial body would leave an old checklist behind when the form cleared it, and the
 *          form always has the whole template on screen. No task is touched (rule 5).
 * DELETE /api/task-templates/[id] — delete the template. The tasks it made stay exactly as they are.
 */
import { z } from 'zod'
import {
  deleteTaskTemplate,
  getTaskTemplate,
  updateTaskTemplate,
} from '@learning-hub/db/repos/task-templates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  templateErrorResponse,
  templateId,
  templateNotFound,
  type TemplateIdContext,
} from '../_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

/** GET /api/task-templates/[id]. */
export const GET = withRoute(async (req: Request, ctx: TemplateIdContext) => {
  requirePrincipal(req, { capability: 'content.read' })
  const id = await templateId(ctx)
  if (id === null) return templateNotFound()
  const template = getTaskTemplate(id)
  if (!template) return templateNotFound()
  return Response.json({ template })
})

/** PATCH /api/task-templates/[id]. */
export const PATCH = withRoute(async (req: Request, ctx: TemplateIdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await templateId(ctx)
  if (id === null) return templateNotFound()
  try {
    const input = await readJson(req, z.unknown())
    const template = updateTaskTemplate(id, input)
    if (!template) return templateNotFound()
    return Response.json({ template })
  } catch (err) {
    return templateErrorResponse(err)
  }
})

/** DELETE /api/task-templates/[id]. */
export const DELETE = withRoute(async (req: Request, ctx: TemplateIdContext) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const id = await templateId(ctx)
  if (id === null) return templateNotFound()
  if (!deleteTaskTemplate(id)) return templateNotFound()
  return Response.json({ deleted: true })
})
