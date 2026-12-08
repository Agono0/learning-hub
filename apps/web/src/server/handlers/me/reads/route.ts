/**
 * GET /api/me/reads?workspaceId=&memberId= — a member's own page read events, newest first
 * (PRM-039 rule 5). Empty when read auditing is off or the member is not active.
 */
import { z } from 'zod'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { listMyReads } from '@learning-hub/db/repos/workspace-audit-trail'
import { readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(500).default(100),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const q = readQuery(req, querySchema)
  // The self view is the caller's own line. The member comes from the principal, so a request
  // that names another member reads the caller's reads, and a caller with no seat reads nothing.
  const memberId = memberIdForActor(q.workspaceId, principal.actorId)
  const reads = memberId ? listMyReads(q.workspaceId, memberId, { limit: q.limit }) : []
  return Response.json({ reads })
})
