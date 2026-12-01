/**
 * POST /api/admin/ownership/transfer — hand ownership to another member
 * (ADX-004, spec 15.4). One atomic action that promotes and demotes in the
 * same transaction and verifies the post-state there (rule 10); the seat
 * count does not change (rule 7).
 */
import { z } from 'zod'
import { transferOwnership } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  newOwnerId: z.string().trim().min(1).max(200),
  oldOwnerNewRole: z.string().trim().min(1).max(50),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(transferOwnership(body))
})
