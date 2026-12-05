/**
 * /api/access/links (PRM-010, PRM-011, PRM-017, PRM-018): share links for one page. A link
 * carries viewer or commenter and an expiry chosen from a short list. The token is in the
 * response of the create call only; it is not stored and cannot be listed again.
 */
import { z } from 'zod'
import {
  AccessRefusal,
  createAccessLink,
  listAccessLinks,
  revokeAccessLink,
} from '@learning-hub/db/repos/access-grants'
import { loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { LINK_EXPIRY_CHOICES } from '@learning-hub/core/access/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const id = z.string().trim().min(1).max(200)
const querySchema = z.object({
  workspaceId: id,
  viewerMemberId: id,
  pageId: id.optional(),
  linkId: id.optional(),
})
const bodySchema = z.object({
  workspaceId: id,
  viewerMemberId: id,
  pageId: id,
  role: z.string().trim().min(1).max(40).default('viewer'),
  expiry: z.enum(LINK_EXPIRY_CHOICES).default('7d'),
  pageTitle: z.string().max(300).nullable().optional(),
})

function refuse(e: unknown): never {
  if (e instanceof AccessRefusal) throw new ApiError(e.status, 'Not allowed', undefined, e.reason)
  throw e
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const q = readQuery(req, querySchema)
  if (!q.pageId) throw new ApiError(400, 'pageId is required')
  const who = loadMemberCapabilities(q.workspaceId, q.viewerMemberId)
  if (!who.active || !who.capabilities.includes('sharing.invite')) {
    return Response.json({ links: [] })
  }
  return Response.json({ links: listAccessLinks(q.workspaceId, q.pageId) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const b = await readJson(req, bodySchema)
  try {
    const { link, token } = await createAccessLink({
      workspaceId: b.workspaceId,
      actorId: b.viewerMemberId,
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
  requirePrincipal(req)
  const q = readQuery(req, querySchema)
  if (!q.linkId) throw new ApiError(400, 'linkId is required')
  try {
    return Response.json({
      revoked: revokeAccessLink({
        workspaceId: q.workspaceId,
        actorId: q.viewerMemberId,
        linkId: q.linkId,
      }),
    })
  } catch (e) {
    return refuse(e)
  }
})
