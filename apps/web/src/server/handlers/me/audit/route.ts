/**
 * GET /api/me/audit?workspaceId=&memberId= — the self view of the audit log (PRM-046 rule 2):
 * only events where the member is the actor or the target, in the same shape as the admin view,
 * with client details left out even when the workspace records them (rule 5). A member with no
 * matching events, or someone who is not a member, gets an empty list and never a refusal.
 */
import { z } from 'zod'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { queryWorkspaceAudit } from '@learning-hub/db/repos/workspace-audit-read'
import { readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const q = readQuery(req, querySchema)
  // The self view asks about the caller's own seat. A named member is not read, so naming one
  // answers the caller's events and never that member's; no seat answers an empty page.
  const out = queryWorkspaceAudit({
    workspaceId: q.workspaceId,
    viewerMemberId: memberIdForActor(q.workspaceId, principal.actorId),
    cursor: q.cursor,
    limit: q.limit,
    selfOnly: true,
  })
  return Response.json(out)
})
