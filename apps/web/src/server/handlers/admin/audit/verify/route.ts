/**
 * POST /api/admin/audit/verify { workspaceId } — walk the audit chain and report
 * the first break (PRM-043 rule 3). Needs `audit.read`. A break writes one `audit.chain_broken`
 * event; nothing is repaired. The answer states the cap (rule 5) and that the check is tamper
 * evidence, not tamper prevention (rule 6).
 * The `viewerMemberId` field this route used to require is gone: nothing read it, and an id a
 * caller names is not an identity - the member is the one the session resolves to (#2827).
 */
import { z } from 'zod'
import { verifyWorkspaceAuditChain } from '@learning-hub/db/repos/workspace-audit-trail'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  requireSeat(principal, body.workspaceId)
  // Running the tamper check is an audit act, and the answer - how many rows, where the chain first
  // breaks - is audit data. The seat above proves the caller belongs here; it does not prove the
  // caller may do this, because a key minted by the owner carries the owner's seat whatever scopes
  // it was issued with, and this route ran the verification for a `page:read` key (#4976). Asked on
  // the principal, like the log itself: `audit.read`, which no scope in the catalog stands for.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: body.workspaceId })
  return Response.json(verifyWorkspaceAuditChain(body.workspaceId))
})
