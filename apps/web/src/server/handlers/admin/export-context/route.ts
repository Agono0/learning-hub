/**
 * GET /api/admin/export-context : the workspaces and members the Exports tab can act as.
 *
 * The pickers feed a roster read and an audit export, so this asks for `members.read` and answers
 * inside the caller's own scope: the install owner sees every live workspace, a member sees only
 * workspaces where their role holds `members.read`, and a soft-deleted workspace is never offered.
 * No scope in `SCOPE_CAPABILITIES` stands for `members.read`, so an API key is refused here, as it
 * already is on `admin/health`.
 *
 * The app has no sign-in that names the viewer, so (like the other admin routes) the caller says
 * which member is acting once a workspace is picked. Per member the payload is id, display name
 * and role: no emails, no dates, no activity.
 */
import { listExportContext } from '@learning-hub/db/repos/admin-export'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'members.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'members.read' })
  return Response.json({
    workspaces: listExportContext({ actorId: principal.actorId, isOwner: principal.isOwner }),
  })
})
