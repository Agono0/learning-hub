/**
 * GET /api/me/reads?workspaceId=&memberId= — a member's own page read events, newest first
 * (PRM-039 rule 5). Empty when read auditing is off or the member is not active.
 */
import { z } from 'zod'
import { listMyReads, loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(500).default(100),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const q = readQuery(req, querySchema)
  const who = loadMemberCapabilities(q.workspaceId, q.memberId)
  const reads = who.memberId ? listMyReads(q.workspaceId, who.memberId, { limit: q.limit }) : []
  return Response.json({ reads })
})
