/**
 * POST /api/invites/accept — accept an invite by token (INV-002, spec
 * 15.14). The seat counts from acceptance (rule 5); the token is consumed
 * in the same transaction, so a second use grants nothing and says who
 * joined (INV-001 rule 2).
 *
 * This is one of the two places a member session is issued (spec 11 PRM-002 rule 5). The invite is
 * accepted by an account, so the seat is bound to that account's actor, and a member who is not the
 * install owner leaves with a session for the workspace they just joined - otherwise the seat is a
 * row nobody can act through. An owner keeps the session they came with: their session already
 * reaches every workspace, and replacing it with a workspace-bound one would narrow it.
 */
import { z } from 'zod'
import { acceptInvite, issueMemberSession } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { resolvePrincipal, sessionCookie } from '@/lib/auth'

const bodySchema = z.object({
  token: z.string().trim().min(10).max(300),
  signedInEmail: z.string().trim().email().max(320).nullable().default(null),
  acceptedBy: z.string().trim().min(1).max(320),
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(req, bodySchema)
  // Optional on purpose: an invite link works without an account, it just cannot mint one. With an
  // account, the seat belongs to it.
  const resolved = resolvePrincipal(req)
  const principal = resolved.ok ? resolved.principal : null
  const joined = acceptInvite({ ...body, actorId: principal?.actorId ?? null })
  if (principal === null || principal.isOwner) {
    return Response.json(joined, { status: 201 })
  }
  const issued = issueMemberSession({
    workspaceId: joined.workspaceId,
    memberId: joined.memberId,
    deviceLabel: 'invite',
  })
  const response = Response.json(
    { ...joined, session: { expiresAt: issued.expiresAt, workspaceId: issued.workspaceId } },
    { status: 201 },
  )
  response.headers.append('set-cookie', sessionCookie(req, issued.token, issued.expiresAt))
  return response
})
