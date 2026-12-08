/**
 * GET /api/task-templates/[id]/export — the template as a small JSON file (spec 19.6, PLN-151).
 *
 * The file carries the format version, the title pattern, the estimate, the checklist, the project
 * title and the tag names — and no row id, no timestamps and no account detail, which is what lets
 * a study system be shared without sharing an account (rule 6). Importing it back is
 * `POST /api/task-templates/import`, which refuses a field it does not know rather than dropping it.
 */
import { getTaskTemplate } from '@learning-hub/db/repos/task-templates'
import { templateFile } from '@learning-hub/core/planner/templates'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { templateId, templateNotFound, type TemplateIdContext } from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** GET /api/task-templates/[id]/export — `{ file }`, the object the import route reads back. */
export const GET = withRoute(async (req: Request, ctx: TemplateIdContext) => {
  requirePrincipal(req, { capability: 'content.read' })
  const id = await templateId(ctx)
  if (id === null) return templateNotFound()
  const template = getTaskTemplate(id)
  if (!template) return templateNotFound()
  return Response.json({ file: templateFile(template) })
})
