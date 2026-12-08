/**
 * POST /api/task-templates/[id]/use — apply a template (spec 19.6, PLN-151).
 *
 * The body carries one value per placeholder. The apply fills the title and the checklist, creates
 * the task, the project and tags it names, and one subtask per checklist line, all in one
 * transaction (rule 4), then stamps the template's last-used time so the picker puts it first.
 *
 * An unfilled placeholder is a 400 that names the placeholder and creates nothing (rule 2): a task
 * called "Review " is worse than a form that asks again. Nothing is scheduled or repeated here — a
 * template never makes a task on its own (rule 3); this route is the person's request.
 */
import { applyTaskTemplate } from '@learning-hub/db/repos/task-templates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  applyValuesSchema,
  templateErrorResponse,
  templateId,
  templateNotFound,
  type TemplateIdContext,
} from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

/** POST /api/task-templates/[id]/use — 201 with the task, its subtask ids and the template. */
export const POST = withRoute(async (req: Request, ctx: TemplateIdContext) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = await templateId(ctx)
  if (id === null) return templateNotFound()
  try {
    const body = await readJson(req, applyValuesSchema)
    const applied = applyTaskTemplate(id, body.values)
    if (!applied) return templateNotFound()
    return Response.json(applied, { status: 201 })
  } catch (err) {
    return templateErrorResponse(err)
  }
})
