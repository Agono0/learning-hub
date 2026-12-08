/**
 * PATCH /api/me — the caller's own principal row (spec 11 PRM-101).
 *
 * Two fields, one row: the handle (PRM-101 rule 2) and the address (rule 3).
 * The row id never changes, so an invite, a grant or an audit entry written
 * before the change still names the same person. The workspace is named in
 * the body because a person is a principal per workspace.
 */
import { z } from 'zod'
import {
  changePrincipalEmail,
  listPrincipals,
  setMemberHandle,
} from '@learning-hub/db/repos/principals'
import {
  memberIdForActor,
  memberWorkspaces,
  workspaceForAdmin,
} from '@learning-hub/db/repos/workspace-admin'
import { listAuditableWorkspaces } from '@learning-hub/db/repos/workspace-audit-read'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'workspace-member' } as const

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

/**
 * GET /api/me — the workspaces the caller holds a seat in, named (PRM-101).
 *
 * "The workspaces I am in", not "the workspaces that exist": the list is `memberWorkspaces`, the
 * caller's own live seats, which is the same read the billing screen and the vault epoch route use
 * to find the workspace they answer for. The account screen needs it because the handle is unique
 * inside a workspace (`setMemberHandle` writes the member row for one workspace), so a screen that
 * cannot name the workspace cannot name the handle it is editing. Before this the screen asked
 * `GET /api/admin/workspaces`, which is owner-only, so a member's screen resolved nothing.
 *
 * The install owner's reach is install-wide rather than a set of seats, so the seats are the answer
 * for everyone who has any and the owner's live workspaces are the fallback when they have none.
 * Both paths answer the same shape - `{ workspaceId, name, role }` - so the screen never branches on
 * who is asking.
 */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const seats = memberWorkspaces(principal.actorId)
  const memberships = seats.length
    ? seats.map((seat) => ({
        workspaceId: seat.workspaceId,
        name: workspaceForAdmin(seat.workspaceId)?.name ?? '',
        role: seat.role,
      }))
    : principal.isOwner
      ? listAuditableWorkspaces({
          actorId: principal.actorId,
          isOwner: principal.isOwner,
        }).map((row) => ({
          workspaceId: row.id,
          name: row.name,
          role: 'owner',
        }))
      : []
  // The current values for one of those seats, so the screen can show what it is about to change.
  // Always the caller's own row, never a `memberId` from the query.
  const named = new URL(req.url).searchParams.get('workspaceId')
  let self: { handle: string; email: string } | null = null
  if (named) {
    requireWorkspaceMember(principal, named)
    // The row is named by its member id, and a session carries the ACCOUNT id: the two differ in
    // every row the product builds, so comparing them answered `null` for a member who does hold a
    // seat. Resolve the row first.
    const selfMemberId = memberIdForActor(named, principal.actorId) ?? principal.actorId
    const row = listPrincipals(named, { includeRemoved: true }).find(
      (entry) => entry.id === selfMemberId,
    )
    if (row) self = { handle: row.handle ?? '', email: row.email }
  }
  // The seat, so a screen can decide what it is before it asks for anything (#7701). A boolean
  // about the caller's own session, which is why it is answered to a member as well.
  // The caller's own account id, so a client surface can tag the offline capture outbox with the
  // account it is running under (CAP-007). Their own id, on their own request: nothing here
  // names anybody else.
  return Response.json({
    memberships,
    principal: self,
    isOwner: principal.isOwner,
    accountId: principal.actorId,
  })
})

export const PATCH = withRoute(async (req: Request) => {
  // A person editing their own principal row is a member write: without it the owner has to set
  // every member's handle and address by hand on a screen built to manage members. It is the
  // caller's own row, so a key is refused: a page:read key could otherwise change the owner's
  // handle and address (#5718).
  const principal = requireSessionOnly(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  // The workspace id is what the caller names, not proof they belong to it. `requireWorkspaceMember`
  // is that proof for a session, and it also refuses a key pointed outside its pinned workspace.
  requireWorkspaceMember(principal, body.workspaceId)
  // The member row this session holds a seat in. A session's actor id is an ACCOUNT, while the
  // writes below name a member ROW, and the two are different ids in every row the product builds
  // (a workspace's first row is `id: newId(), actorId: creatorId`, and an invite is accepted with
  // the invite's id and the account that accepts it). Resolving the row is what lets a member edit
  // their own row at all; the fallback keeps an owner with no member row on the old path.
  const selfMemberId = memberIdForActor(body.workspaceId, principal.actorId) ?? principal.actorId
  const memberId = body.memberId ?? selfMemberId
  // The seat proves the caller may write here, not whose row. This route is `me`: it writes the
  // caller's row and nobody else's, for every caller including the install owner. The members routes
  // merge, suspend and restore; none of them edits a handle or an address, so an owner who wants to
  // change someone else's has no route today. Letting them through here would make this a second
  // members-write route under a name that contradicts it.
  // `memberId` stays in the body schema so a foreign id is refused here, by name: dropping the field
  // would let the schema strip it and silently write the caller's own row instead. The comparison is
  // against the resolved ROW id, because that is what `memberId` names.
  if (memberId !== selfMemberId) {
    throw new ApiError(403, 'Not allowed', undefined, 'not_your_principal')
  }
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
