/**
 * POST /api/admin/members/deactivate (spec 15.55, DAC-001).
 *
 * Owner-only. The actor is the verified session's member (`principal.actorId`), never a body field.
 * Sign-in stops and the member's sessions in this workspace end; content and history stay.
 */
import { z } from 'zod'
import { deactivateMember } from '@learning-hub/db/repos/member-deactivation'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
  reason: z.string().max(2000).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  requirePrincipal(req, { workspaceId: body.workspaceId })
  const result = deactivateMember({
    workspaceId: body.workspaceId,
    actorId: principal.actorId,
    memberId: body.memberId,
    reason: body.reason,
  })
  return Response.json({ ok: true, ...result })
})
