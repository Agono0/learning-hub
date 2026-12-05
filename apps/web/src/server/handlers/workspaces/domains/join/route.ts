/**
 * POST /api/workspaces/domains/join — join a workspace through a verified
 * domain (INV-004 rules 4 and 5, spec 15.14). The join is confirmed by the
 * person, never silent; the seat limit stops it with a stated reason.
 */
import { z } from 'zod'
import { joinViaDomain } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  confirmedByJoiner: z.boolean(),
  seatLimit: z.number().int().min(1).nullable().optional(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const { seatLimit, ...input } = body
  return Response.json(joinViaDomain(input, { seatLimit: seatLimit ?? null }), { status: 201 })
})
