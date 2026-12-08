/**
 * GET /api/automations/date-sources?workspaceId= : the forms of a workspace with their date
 * questions and zone, so the date watcher setup row can offer real choices instead of ids
 * to type (ADT-001). Forms with no date question are left out.
 */
import { z } from 'zod'
import { listFormFields, listFormsByWorkspace } from '@learning-hub/db/repos/forms'
import { withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const query = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const { workspaceId } = query.parse({ workspaceId: url.searchParams.get('workspaceId') })
  requireSeat(principal, workspaceId)
  const sources = listFormsByWorkspace(workspaceId)
    .map((f) => ({
      id: f.id,
      title: f.title,
      zone: (f.settings as { timezone?: string }).timezone ?? 'UTC',
      fields: listFormFields(f.id)
        .filter((x) => x.propertyType === 'date')
        .map((x) => ({ id: x.id, label: x.label })),
    }))
    .filter((f) => f.fields.length > 0)
  return Response.json({ sources })
})
