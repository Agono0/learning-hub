/**
 * GET /api/workspaces/session-summary?workspaceId= — per-member session counts and last activity
 * for the admin console (DVC-003 rule 2).
 *
 * Counts and times only. The member's actor id is used inside `memberSessionSummaries` to find the
 * sessions and never leaves the server, and neither does a place or a device: an admin sees how
 * many sessions a member has open and when they were last active, which is the whole of what the
 * rule allows.
 *
 * The workspace predicate lives in the query inside `memberSessionSummaries`, so the rows are
 * scoped even if a caller forgets to check. `requirePrincipal` below is the route's own gate on
 * top of that, not a substitute for it.
 */
import { z } from 'zod'
import { memberSessionSummaries, workspaceRoleOf } from '@learning-hub/db/repos/auth-sessions'
import { readQuery, withRoute } from '@/lib/api'
import { ApiError } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'members.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
})

export const GET = withRoute(async (req: Request) => {
  /* Anonymous first: a route that answers an unauthenticated caller with a validation error has
     told them the route exists and what it wants, which is not a refusal. Then the seat, then the
     role: this is the admin console's session panel, so a workspace admin reads it and a member
     without an admin seat does not. The role check below used to sit under a gate that refused
     every member before it ran, which made the console's panel refuse the one reader it was
     written for. */
  const principal = requirePrincipal(req, { capability: 'members.read', allowMember: true })
  const q = readQuery(req, querySchema)
  requireWorkspaceMember(principal, q.workspaceId)
  // Whether the viewer may end sessions is decided here, from their own seat, and sent with the
  // counts so the console can show the control with its refusal next to it rather than hide it.
  // It is not the gate: the POST route decides again for itself before anything is ended.
  const role = workspaceRoleOf(q.workspaceId, principal.actorId)
  if (!principal.isOwner && role !== 'owner' && role !== 'admin')
    throw new ApiError(403, 'Not allowed', undefined, 'admin_required')
  const canEndSessions = principal.isOwner || role === 'owner' || role === 'admin'
  return Response.json(
    { members: memberSessionSummaries(q.workspaceId), viewer: { canEndSessions } },
    { headers: { 'cache-control': 'no-store' } },
  )
})
