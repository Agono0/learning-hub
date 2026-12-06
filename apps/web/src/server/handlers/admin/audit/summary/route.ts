/**
 * GET /api/admin/audit/summary?workspaceId=&viewerMemberId= — what the security page shows above
 * the log: the retention window, when the chain was last verified (PRM-043 UI), and the repeated
 * denials of the last 24 hours (PRM-047 banner). Needs `audit.read`.
 */
import { z } from 'zod'
import {
  auditRetentionDays,
  lastAuditVerify,
  loadMemberCapabilities,
  repeatedDenialsSummary,
} from '@learning-hub/db/repos/workspace-audit-trail'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  viewerMemberId: z.string().trim().min(1).max(200),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  requireSeat(principal, q.workspaceId)
  const who = loadMemberCapabilities(q.workspaceId, q.viewerMemberId)
  if (!who.capabilities.includes('audit.read')) {
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  }
  return Response.json({
    retentionDays: auditRetentionDays(q.workspaceId),
    lastVerify: lastAuditVerify(q.workspaceId),
    denials: repeatedDenialsSummary(q.workspaceId),
  })
})
