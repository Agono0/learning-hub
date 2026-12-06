/**
 * POST /api/admin/audit/verify { workspaceId, viewerMemberId } — walk the audit chain and report
 * the first break (PRM-043 rule 3). Needs `audit.read`. A break writes one `audit.chain_broken`
 * event; nothing is repaired. The answer states the cap (rule 5) and that the check is tamper
 * evidence, not tamper prevention (rule 6).
 */
import { z } from 'zod'
import {
  loadMemberCapabilities,
  verifyWorkspaceAuditChain,
} from '@learning-hub/db/repos/workspace-audit-trail'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  viewerMemberId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  requireSeat(principal, body.workspaceId)
  const who = loadMemberCapabilities(body.workspaceId, body.viewerMemberId)
  if (!who.capabilities.includes('audit.read')) {
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  }
  return Response.json(verifyWorkspaceAuditChain(body.workspaceId))
})
