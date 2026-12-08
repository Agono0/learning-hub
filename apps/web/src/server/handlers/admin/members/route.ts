/**
 * GET /api/admin/members?workspaceId= — the member list (ADX-001, spec
 * 15.4): role, state, last activity DATE (never presence, rule 2), pending
 * invite and seat flag. Private page content is unreachable through this
 * surface (rule 3).
 *
 * PATCH /api/admin/members — set, extend or shorten one member's end date
 * (MXP-001, spec 15.107). Owner only; the date, its warning pair and its
 * audit line come back with the write.
 */
import { z } from 'zod'
import {
  listMembers,
  memberIdForActor,
  setMemberEndDate,
  sweepLapsedMembers,
} from '@learning-hub/db/repos/workspace-admin'
import { compareMembers, paginateMembers } from '@learning-hub/core/workspace'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['members.read', 'members.role'],
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  cursor: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

const endDateSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
  /** A calendar day in the workspace's timezone; core refuses anything else. */
  endsAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'the end date must be a calendar day'),
})

export const GET = withRoute(async (req: Request) => {
  // Refuse an anonymous caller for its identity before its parameters are judged.
  requirePrincipal(req)
  // MXP-001: end the sessions of members whose end date has arrived. The gate refuses them on
  // their next request anyway; this stops a session that was already live from being presentable,
  // and this read is where a person looks at members. Idempotent, and a no-op when nothing lapsed.
  sweepLapsedMembers()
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

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, endDateSchema)
  // Ending a member's seat is a change to the workspace's people, so the route asks for
  // `members.role` itself, against the workspace the body names: without it the call above reads
  // the key's identity and nothing of its scopes, and a key minted for anything at all could set a
  // seat's end date. `readJson` above has already held a key to its pin against that workspace.
  requirePrincipal(req, { capability: 'members.role', workspaceId: body.workspaceId })
  // A body that names an actor must name the caller: the panel acts as the signed-in person.
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // Setting a seat's end date changes the workspace's people (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  return Response.json(setMemberEndDate(body))
})
