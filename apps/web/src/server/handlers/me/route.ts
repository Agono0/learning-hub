/**
 * PATCH /api/me — the caller's own principal row (spec 11 PRM-101).
 *
 * Two fields, one row: the handle (PRM-101 rule 2) and the address (rule 3).
 * The row id never changes, so an invite, a grant or an audit entry written
 * before the change still names the same person. The workspace is named in
 * the body because a person is a principal per workspace.
 */
import { z } from 'zod'
import { changePrincipalEmail, memberIdForActor, setMemberHandle } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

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

export const PATCH = withRoute(async (req: Request) => {
  // A member holds a session and this route writes their own row, so the check is the seat, not
  // the role: without `allowMember` the account screen was owner-only and a member could not set
  // their own handle or address at all.
  const principal = requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  // The workspace id is what the caller names, not proof they belong to it. `requireWorkspaceMember`
  // is that proof for a session, and it also refuses a key pointed outside its pinned workspace.
  requireWorkspaceMember(principal, body.workspaceId)
  // The member row this session holds a seat in. A session's actor id is an ACCOUNT, while the
  // writes below name a member ROW, and the two are different ids (an invite mints the row, the
  // accept binds the account to it). Resolving the row is what lets a member edit their own row;
  // the fallback keeps the install-owner case, where the row id is the actor id, working as before.
  const selfMemberId = memberIdForActor(body.workspaceId, principal.actorId) ?? principal.actorId
  const memberId = body.memberId ?? selfMemberId
  const result: Record<string, unknown> = { memberId }
  if (body.handle !== undefined) {
    const handle = setMemberHandle({
      workspaceId: body.workspaceId,
      actorId: selfMemberId,
      memberId,
      handle: body.handle,
    })
    result.handle = handle.handle
  }
  if (body.email !== undefined) {
    const email = changePrincipalEmail({
      workspaceId: body.workspaceId,
      actorId: selfMemberId,
      memberId,
      email: body.email,
    })
    result.email = email.email
    // PRM-101 rule 1: the new address is unverified until the person proves it.
    result.emailVerified = false
  }
  return Response.json(result)
})
