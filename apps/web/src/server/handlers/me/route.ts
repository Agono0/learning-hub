/**
 * GET /api/me — who the caller is, and which workspace their session is pinned to.
 *
 * The client reads its workspace from here rather than from localStorage: the session row on
 * the server holds it, so a switch in another tab cannot leave a screen acting on the previous
 * workspace (#2430, #2444).
 *
 * PATCH /api/me — the caller's own principal row (spec 11 PRM-101).
 *
 * Two fields, one row: the handle (PRM-101 rule 2) and the address (rule 3).
 * The row id never changes, so an invite, a grant or an audit entry written
 * before the change still names the same person. The workspace is named in
 * the body because a person is a principal per workspace.
 */
import { z } from 'zod'
import { changePrincipalEmail, setMemberHandle } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z
  .object({
    workspaceId: z.string().trim().min(1).max(200),
    memberId: z.string().trim().min(1).max(200).optional(),
    handle: z.string().trim().min(1).max(64).optional(),
    email: z.string().trim().min(3).max(320).optional(),
  })
  .refine((body) => body.handle !== undefined || body.email !== undefined, {
    message: 'send a handle or an email',
  })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  return Response.json({
    actorId: principal.actorId,
    workspaceId: principal.workspaceId,
    isOwner: principal.isOwner,
    via: principal.via,
  })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const memberId = body.memberId ?? principal.actorId
  const result: Record<string, unknown> = { memberId }
  if (body.handle !== undefined) {
    const handle = setMemberHandle({
      workspaceId: body.workspaceId,
      actorId: principal.actorId,
      memberId,
      handle: body.handle,
    })
    result.handle = handle.handle
  }
  if (body.email !== undefined) {
    const email = changePrincipalEmail({
      workspaceId: body.workspaceId,
      actorId: principal.actorId,
      memberId,
      email: body.email,
    })
    result.email = email.email
    // PRM-101 rule 1: the new address is unverified until the person proves it.
    result.emailVerified = false
  }
  return Response.json(result)
})
