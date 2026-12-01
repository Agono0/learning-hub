/**
 * /api/access/grants (PRM-004 to PRM-008, PRM-107): the grants on one page. A grant names a
 * principal, a role up to the caller's own, allow or deny, page or tree scope, and an optional
 * absolute expiry. Changing one writes a `grant.created` or `grant.removed` audit event.
 */
import { z } from 'zod'
import {
  AccessRefusal,
  listPageAccessGrants,
  loadMemberCapabilities,
  removeAccessGrant,
  setAccessGrant,
} from '@learning-hub/db'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const id = z.string().trim().min(1).max(200)
const querySchema = z.object({
  workspaceId: id,
  viewerMemberId: id,
  pageId: id.optional(),
  grantId: id.optional(),
})
const bodySchema = z.object({
  workspaceId: id,
  viewerMemberId: id,
  pageId: id,
  scope: z.enum(['page', 'tree']).default('page'),
  principalKind: z.enum(['user', 'group']).default('user'),
  principalId: id,
  role: z.string().trim().min(1).max(40),
  effect: z.enum(['allow', 'deny']).default('allow'),
  expiresAtMs: z.number().int().positive().nullable().optional(),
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
  // Members only. Someone who is not one sees an empty list, never a refusal that confirms a page.
  const who = loadMemberCapabilities(q.workspaceId, q.viewerMemberId)
  if (!who.active) return Response.json({ grants: [] })
  return Response.json({ grants: listPageAccessGrants(q.workspaceId, q.pageId) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const b = await readJson(req, bodySchema)
  try {
    const grant = setAccessGrant({
      workspaceId: b.workspaceId,
      actorId: b.viewerMemberId,
      pageId: b.pageId,
      scope: b.scope,
      principalKind: b.principalKind,
      principalId: b.principalId,
      role: b.role,
      effect: b.effect,
      expiresAtMs: b.expiresAtMs ?? null,
      pageTitle: b.pageTitle ?? null,
    })
    return Response.json({ grant })
  } catch (e) {
    return refuse(e)
  }
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const q = readQuery(req, querySchema)
  if (!q.grantId) throw new ApiError(400, 'grantId is required')
  try {
    return Response.json({
      removed: removeAccessGrant({
        workspaceId: q.workspaceId,
        actorId: q.viewerMemberId,
        grantId: q.grantId,
      }),
    })
  } catch (e) {
    return refuse(e)
  }
})
