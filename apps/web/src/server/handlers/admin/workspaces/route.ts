/**
 * GET /api/admin/workspaces — every workspace the admin screens can point at, by name
 * (PRM-041). The admin surface has no session yet, so the audit screen picks a workspace and
 * then a member to read as; this is the list for the first picker.
 */
import { listWorkspacesForAdmin } from '@learning-hub/db'
import { withRoute } from '@/lib/api'

export const GET = withRoute(async () => {
  return Response.json({ workspaces: listWorkspacesForAdmin() })
})
