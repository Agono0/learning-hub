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
import { pageExists } from '@learning-hub/db/repos/pages'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { LINK_EXPIRY_CHOICES } from '@learning-hub/core/access/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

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

/** A link names a page. A page that is not there is a 404, never a link to nothing. */
function requirePage(pageId: string): void {
  if (!pageExists(pageId)) throw new ApiError(404, 'Page not found')
}

// A key is bound by its own scopes as well as by its owner's seat: reading who has a link needs a
// key that may read pages, and making or revoking one needs a key that may edit them (`page:write`).
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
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
  requirePage(q.pageId)
  return Response.json({ links: listAccessLinks(q.workspaceId, q.pageId) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const b = await readJson(req, bodySchema)
  const actorId = actingMemberId(principal.actorId, b.workspaceId)
  // The page check comes after the capability check, so a seat without the capability learns
  // nothing about which pages exist.
  if (loadMemberCapabilities(b.workspaceId, actorId).capabilities.includes('sharing.invite'))
    requirePage(b.pageId)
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
