/**
 * POST /api/admin/workspace/delete — schedule a workspace delete (ADX-006,
 * spec 15.4): owner only, typed name, then read-only with a banner naming
 * the date (rules 1 and 2). Billing stops at the scheduled date (rule 6).
 */
import { z } from 'zod'
import { scheduleWorkspaceDelete } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  typedName: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  return Response.json(scheduleWorkspaceDelete(body))
})
