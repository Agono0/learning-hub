/**
 * POST /api/workspaces/invites/extend — push one invite's expiry by seven
 * days, once (PRM-024 rule 3). An expired invite cannot be extended; it is
 * revoked and reissued (rule 4).
 */
import { z } from 'zod'
import { extendInvite } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  inviteId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(extendInvite(body))
})
