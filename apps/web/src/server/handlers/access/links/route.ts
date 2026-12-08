/**
 * /api/access/links (PRM-010, PRM-011, PRM-017, PRM-018): share links for one page. A link
 * carries viewer or commenter and an expiry chosen from a short list. The token is in the
 * response of the create call only; it is not stored and cannot be listed again.
 *
 * The acting member is the signed-in person's own seat in the workspace, read from the principal
 * (`memberIdForActor`), never from the request. A body or query field that names a member is
 * ignored: nothing here needs to act as somebody else, and the capability the repo checks below
 * (in `createAccessLink` and `revokeAccessLink`) is asked of the acting member.
 */
import { z } from 'zod'
import {
  AccessRefusal,
  createAccessLink,
  listAccessLinks,
  revokeAccessLink,
} from '@learning-hub/db/repos/access-grants'
import { pageWorkspaceIdOf } from '@learning-hub/db/repos/pages'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { LINK_EXPIRY_CHOICES } from '@learning-hub/core/access/index'
import type { Principal } from '@learning-hub/core/auth/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { pageUnavailable, requirePageAccess } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read', 'sharing.invite'],
} as const

const id = z.string().trim().min(1).max(200)
const querySchema = z.object({
  workspaceId: id,
  pageId: id.optional(),
  linkId: id.optional(),
})
const bodySchema = z.object({
  workspaceId: id,
  pageId: id,
  role: z.string().trim().min(1).max(40).default('viewer'),
  expiry: z.enum(LINK_EXPIRY_CHOICES).default('7d'),
  pageTitle: z.string().max(300).nullable().optional(),
})

function refuse(e: unknown): never {
  if (e instanceof AccessRefusal) throw new ApiError(e.status, 'Not allowed', undefined, e.reason)
  throw e
}

/**
 * The member row the caller acts as in this workspace. A caller with no live seat has no member to
 * act as, so it is refused rather than given a member id from the request.
 */
function actingMemberId(actorId: string, workspaceId: string): string {
  const memberId = memberIdForActor(workspaceId, actorId)
  if (memberId === null) throw new ApiError(403, 'Not allowed', undefined, 'no_seat')
  return memberId
}

/**
 * A link names a page, and being seated in the workspace is not access to it. The grants that decide
 * what the caller may do with the page are written in the page's own workspace, which is not the
 * workspace this screen names, so the page's workspace is where the seat is read. A page that is not
 * there, and a page the caller cannot reach, answer the same 404.
 */
function requirePageSeat(
  principal: Principal,
  pageId: string,
  need: 'content.read' | 'sharing.invite',
  operation: 'read' | 'write',
): void {
  const pageWorkspaceId = pageWorkspaceIdOf(pageId)
  if (pageWorkspaceId === null) throw pageUnavailable()
  requirePageAccess(principal, pageWorkspaceId, pageId, need, operation)
}

// A key is bound by its own scopes as well as by its owner's seat: reading who has a link needs a
// key that may read pages, and making or revoking one needs a key that may edit them (`page:write`).
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const q = readQuery(req, querySchema)
  if (!q.pageId) throw new ApiError(400, 'pageId is required')
  const who = loadMemberCapabilities(
    q.workspaceId,
    actingMemberId(principal.actorId, q.workspaceId),
  )
  if (!who.active || !who.capabilities.includes('sharing.invite')) {
    return Response.json({ links: [] })
  }
  // A share link names a page, and being seated in the workspace is not access to it: the caller's
  // seat on the page is what decides, and a page they cannot open answers as a missing one does.
  requirePageSeat(principal, q.pageId, 'content.read', 'read')
  return Response.json({ links: listAccessLinks(q.workspaceId, q.pageId) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const b = await readJson(req, bodySchema)
  const actorId = actingMemberId(principal.actorId, b.workspaceId)
  // The page check comes after the capability check, so a seat without the capability learns
  // nothing about which pages exist.
  if (loadMemberCapabilities(b.workspaceId, actorId).capabilities.includes('sharing.invite'))
    // Minting a link is a sharing decision about that page, so the need is the capability the link
    // grants, asked of the caller on the page itself rather than of the workspace.
    requirePageSeat(principal, b.pageId, 'sharing.invite', 'write')
  try {
    const { link, token } = await createAccessLink({
      workspaceId: b.workspaceId,
      actorId,
      pageId: b.pageId,
      role: b.role,
      expiry: b.expiry,
      pageTitle: b.pageTitle ?? null,
    })
    return Response.json({ link, token })
  } catch (e) {
    return refuse(e)
  }
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const q = readQuery(req, querySchema)
  if (!q.linkId) throw new ApiError(400, 'linkId is required')
  const actorId = actingMemberId(principal.actorId, q.workspaceId)
  try {
    return Response.json({
      revoked: revokeAccessLink({
        workspaceId: q.workspaceId,
        actorId,
        linkId: q.linkId,
      }),
    })
  } catch (e) {
    return refuse(e)
  }
})
