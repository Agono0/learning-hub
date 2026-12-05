/**
 * PATCH /api/me — the caller's own principal row (spec 11 PRM-101).
 *
 * Two fields, one row: the handle (PRM-101 rule 2) and the address (rule 3).
 * The row id never changes, so an invite, a grant or an audit entry written
 * before the change still names the same person. The workspace is named in
 * the body because a person is a principal per workspace.
 */
import { z } from 'zod'
import { changePrincipalEmail, listPrincipals, setMemberHandle } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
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

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
})

/**
 * GET /api/me?workspaceId= — the caller's own row: handle, address, and whether the address is
 * verified (PRM-101 rules 2 and 3).
 *
 * The screen that edits these two fields had no read at all, so it opened with both boxes empty
 * and could not tell a person what either currently is. The member id is the principal's own and
 * is never taken from the query, so this cannot read anyone else's row.
 */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  const row = listPrincipals(q.workspaceId).find((entry) => entry.id === principal.actorId)
  if (!row) {
    return Response.json({ ok: false, code: 'member_not_found' }, { status: 404 })
  }
  return Response.json({
    ok: true,
    member: {
      memberId: row.id,
      handle: row.handle,
      email: row.email,
      emailVerified: row.emailVerifiedAt !== null,
    },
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
