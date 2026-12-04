/**
 * POST /api/workspace/tokens/revoke — end a token (PRM-125, PAT-002). It stays in the list with
 * the time it ended, so the person can see what they ended.
 *
 * PAT-002 adds the workspace's rules on top: revoking another member's token needs a workspace
 * owner and a stated reason from the closed list, the member is told, and the audit entry names
 * the token by name and scope, never by secret. The caller of the API still gets a plain
 * invalid-token error afterwards, because the caller may be the attacker.
 */
import { z } from 'zod'
import { listApiTokens, listMembers, memberIdForActor, revokeApiToken } from '@learning-hub/db'
import { revokeDecision } from '@learning-hub/core/workspace/tokens'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  tokenId: z.string().trim().min(1).max(200),
  reason: z.string().trim().max(200).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  requirePrincipal(req, { workspaceId: body.workspaceId })
  const token = listApiTokens(body.workspaceId).find((row) => row.id === body.tokenId)
  if (!token) throw new ApiError(404, 'No token with that id.', undefined, 'token_not_found')
  const members = listMembers(body.workspaceId)
  // listMembers projects actorId away, so find the caller's row through their member id.
  const selfMemberId = memberIdForActor(body.workspaceId, principal.actorId)
  const actorIsOwner = members.find((member) => member.id === selfMemberId)?.role === 'owner'
  const decision = revokeDecision({
    actorIsOwner,
    actorIsTokenOwner: token.creatorId === principal.actorId,
    reason: body.reason ?? '',
  })
  if (!decision.ok) {
    throw new ApiError(400, decision.reason, undefined, decision.code)
  }
  const revoked = revokeApiToken({ workspaceId: body.workspaceId, tokenId: body.tokenId })
  return Response.json({ ...revoked, notifyMember: decision.notifyMember })
})
