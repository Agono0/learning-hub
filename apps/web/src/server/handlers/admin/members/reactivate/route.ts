/**
 * POST /api/admin/members/reactivate (spec 15.55, DAC-003).
 *
 * Owner-only. The actor is the verified session's member (`principal.actorId`), never a body field.
 * Restores the member exactly as they were; the record was never touched.
 */
import { z } from 'zod'
import { reactivateMember } from '@learning-hub/db/repos/member-deactivation'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  requirePrincipal(req, { workspaceId: body.workspaceId })
  const result = reactivateMember({
    workspaceId: body.workspaceId,
    actorId: principal.actorId,
    memberId: body.memberId,
  })
  return Response.json({ ok: true, ...result })
})
