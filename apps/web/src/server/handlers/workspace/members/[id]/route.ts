/**
 * DELETE /api/workspace/members/[id] — remove a member (spec 11 PRM-103, PRM-104).
 *
 * The request carries the principal that takes over the member's content, because
 * PRM-103 rule 1 will not let a removal run without one: nothing the person made is
 * deleted and nothing is left owned by a principal with no access. The owner is never
 * removable (PRM-104 rule 6) and the last admin is refused in the repo, so both of
 * those refusals come back as a 400 with the constraint named.
 *
 * The capability check lives in the repo (`members.remove` in THAT workspace), so a
 * member id from a workspace the caller cannot manage is refused there instead of
 * being written across tenants.
 */
import { z } from 'zod'
import { removeMember } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

type MemberContext = { params: Promise<{ id: string }> }

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  branch: z.enum(['transfer', 'archive', 'delete']),
  /** PRM-103 rule 1: required, so the dialog and the route agree on the gate. */
  reassignTo: z.string().trim().min(1).max(200),
})

export const DELETE = withRoute(async (req: Request, ctx: MemberContext) => {
  const principal = requirePrincipal(req)
  const memberId = (await ctx.params).id?.trim()
  if (!memberId) throw new ApiError(400, 'a member id is required')
  const body = await readJson(req, bodySchema)
  if (body.reassignTo === memberId) {
    throw new ApiError(400, 'content cannot be reassigned to the member being removed')
  }
  const result = removeMember({
    workspaceId: body.workspaceId,
    actorId: principal.actorId,
    memberId,
    branch: body.branch,
    reassignTo: body.reassignTo,
  })
  return Response.json(result)
})
