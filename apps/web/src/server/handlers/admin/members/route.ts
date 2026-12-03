/**
 * GET /api/admin/members?workspaceId= — the member list (ADX-001, spec
 * 15.4): role, state, last activity DATE (never presence, rule 2), pending
 * invite and seat flag. Private page content is unreachable through this
 * surface (rule 3).
 */
import { z } from 'zod'
import { listMembers, memberIdForActor } from '@learning-hub/db'
import { compareMembers, paginateMembers } from '@learning-hub/core/workspace'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  cursor: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

export const GET = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req)
  const { workspaceId, cursor, limit } = readQuery(req, querySchema)
  // members.read, not just a session: the list names every member's role and address.
  const principal = requirePrincipal(req, { capability: 'members.read', workspaceId })
  const members = listMembers(workspaceId).sort(compareMembers)
  const page = paginateMembers(members, { cursor, limit })
  // Who the caller is in THIS workspace. The admin panels act as the signed-in person, so they
  // need this row instead of asking which member to pretend to be. Null means the caller holds no
  // live seat here, and every admin write will refuse; the panel says so before offering a button.
  const selfMemberId = memberIdForActor(workspaceId, principal.actorId)
  return Response.json({ members: page.rows, nextCursor: page.nextCursor, selfMemberId })
})
