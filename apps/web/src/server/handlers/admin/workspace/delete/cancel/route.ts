/**
 * POST /api/admin/workspace/delete/cancel — cancel a scheduled delete in
 * one action during the grace period (ADX-006 rule 3, spec 15.4).
 */
import { z } from 'zod'
import { cancelWorkspaceDelete } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  return Response.json(cancelWorkspaceDelete(body))
})
