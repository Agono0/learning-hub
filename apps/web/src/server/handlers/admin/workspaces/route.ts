/**
 * GET /api/admin/workspaces — the workspaces this caller may point the admin screens at, by name
 * (PRM-041). This is the first picker on the admin surface: a workspace, then a member to read as.
 *
 * The list is the input to the audited surfaces, so it asks for the capability they ask for,
 * `audit.read`, instead of a bare session. No key scope in `SCOPE_CAPABILITIES` stands for
 * `audit.read`, so a key is refused here; that is the same answer the money gate gives a key, and
 * a scope for the tenant list is its own decision rather than a side effect of this one.
 *
 * The read itself is scoped to the caller rather than being the whole table: the owner is seated
 * in every live workspace, a member only in the ones where their role holds `audit.read`, and a
 * deleted workspace is not offered at all. See `listAuditableWorkspaces`.
 */
import { listAuditableWorkspaces } from '@learning-hub/db/repos/workspace-audit-read'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'audit.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'audit.read' })
  return Response.json({
    workspaces: listAuditableWorkspaces({
      actorId: principal.actorId,
      isOwner: principal.isOwner,
    }),
  })
})
