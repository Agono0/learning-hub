/**
 * POST /api/workspaces/domains/join — join a workspace through a verified
 * domain (INV-004 rules 4 and 5, spec 15.14). The join is confirmed by the
 * person, never silent; the seat limit stops it with a stated reason.
 */
import { z } from 'zod'
import { joinViaDomain } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { seatLimit } from '@/server/admin-console'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  confirmedByJoiner: z.boolean(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // The cap is the workspace's plan, not a number the joiner sends: the join route has no member
  // claim in front of it, so a request-carried limit let anyone with a domain address fill a
  // workspace past its seats (INV-004 rules 4 and 5).
  return Response.json(
    joinViaDomain(body, { seatLimit: seatLimit(body.workspaceId, new Date().toISOString()) }),
    { status: 201 },
  )
})
