/**
 * GET /api/admin/audit/summary?workspaceId= — what the security page shows above
 * the log: the retention window, when the chain was last verified (PRM-043 UI), and the repeated
 * denials of the last 24 hours (PRM-047 banner). Needs `audit.read`.
 * The `viewerMemberId` parameter this route used to require is gone: nothing read it, and an id a
 * caller names is not an identity - the member is the one the session resolves to (#2827).
 */
import { z } from 'zod'
import {
  auditRetentionDays,
  lastAuditVerify,
  repeatedDenialsSummary,
} from '@learning-hub/db/repos/workspace-audit-trail'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  requireSeat(principal, q.workspaceId)
  // The seat above says the caller belongs in this workspace; it does not say the caller may read
  // the log. Asked on the PRINCIPAL, not on the seat the request names: a key minted by the owner
  // carries the owner's seat whatever scopes it was issued with, so the seat check answered yes for
  // a `page:read` key and it read the denial summary - the map of what this workspace has been
  // refusing (#4975). `audit.read` is what the log itself and its nav ask for, and no scope in the
  // catalog stands for it, so a key cannot hold it.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: q.workspaceId })
  return Response.json({
    retentionDays: auditRetentionDays(q.workspaceId),
    lastVerify: lastAuditVerify(q.workspaceId),
    denials: repeatedDenialsSummary(q.workspaceId),
  })
})
