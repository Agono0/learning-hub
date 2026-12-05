/**
 * GET /api/admin/export-context : the workspaces and members the Exports tab can act as.
 *
 * The app has no sign-in that names the viewer, so (like the other admin routes) the caller
 * says which member is acting. This route gives the picker its options: workspace id and
 * name, and per member only id, display name and role. No emails, no dates, no activity.
 */
import { listExportContext } from '@learning-hub/db/repos/admin-export'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ workspaces: listExportContext() })
})
