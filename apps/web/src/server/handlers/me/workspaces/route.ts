/**
 * GET /api/me/workspaces - the workspaces the caller holds a seat in, named.
 *
 * The account screen edits a handle and an address, and both are unique inside a workspace, so the
 * screen has to name one before it can offer either. It used to read `/api/admin/workspaces`,
 * which is owner-only: a member's screen resolved nothing, so every check and every save went out
 * with an empty workspace id and the routes refused it. The one screen built for a person's own
 * settings was unusable for every member.
 *
 * The list is the caller's own seats and nothing else: `memberWorkspaces` reads the
 * `workspace_members` rows bound to the session's actor, so no other person's seat, name or role
 * can reach it. A caller with no seat at all is answered `403 no_seat` rather than an empty list,
 * because an empty success reads the same as a query that broke, and the screen has something
 * different to say for each.
 *
 * The install owner's reach is install-wide rather than a set of seats, so the owner's live
 * workspaces are the fallback when they hold no member row. The shape is the same either way, so
 * the screen never branches on who is asking.
 */
import { workspaceLabel } from '@learning-hub/db/repos/auth-sessions'
import { memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import { listAuditableWorkspaces } from '@learning-hub/db/repos/workspace-audit-read'
import { ApiError, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  // A member holds a session and these are their own settings, so the seat is the check here.
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const seats = memberWorkspaces(principal.actorId)
  const memberships = seats.length
    ? seats.map((seat) => ({
        workspaceId: seat.workspaceId,
        name: workspaceLabel(seat.workspaceId) ?? '',
        role: seat.role,
      }))
    : principal.isOwner
      ? // The owner's reach is install-wide rather than a set of seats, so the live workspaces are
        // the answer when no member row names them; this is the list the owner's screen already
        // read before this route existed.
        listAuditableWorkspaces({ actorId: principal.actorId, isOwner: true }).map((row) => ({
          workspaceId: row.id,
          name: row.name,
          role: 'owner',
        }))
      : []
  if (memberships.length === 0) {
    throw new ApiError(403, 'You are not in a workspace yet', undefined, 'no_seat')
  }
  return Response.json({ memberships })
})
