/**
 * GET /api/admin/workspaces — every workspace the admin screens can point at, by name
 * (PRM-041). The admin surface has no session yet, so the audit screen picks a workspace and
 * then a member to read as; this is the list for the first picker.
 */
import { listWorkspacesForAdmin } from '@learning-hub/db/repos/workspace-audit-read'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ workspaces: listWorkspacesForAdmin() })
})
