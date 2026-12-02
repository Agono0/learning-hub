/**
 * Direct share rows of a page (spec 04 PGS-320, PGS-322).
 *
 * POST   /api/pages/[id]/grants?workspaceId=  { principalId, level }
 * DELETE /api/pages/[id]/grants?workspaceId=&principalId=
 *   Adding someone or changing their level is one upsert. Removing the owner's own row is refused,
 *   and so is lowering the last full access row to something less, so a page can never end up with
 *   nobody able to manage it.
 */
import { z } from 'zod'
import { GranterRefused, PageGrantRefused } from '@learning-hub/core/access/inheritance'
import {
  assertCanManageGrants,
  listPageGrants,
  removePageGrant,
  setPageGrant,
} from '@learning-hub/db'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  conflict,
  pageAction,
  pageScope,
  refuse,
  routeId,
  scopedPage,
  type IdContext,
} from '../../_collab'

const bodySchema = z
  .object({
    principalId: z.string().min(1).max(128),
    level: z.enum(['full', 'edit', 'comment', 'view']),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req)
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const people = listPageGrants(pageId)
    const full = people.filter((grant) => grant.level === 'full')
    // The same rule DELETE follows: the last person who can manage the page keeps that level.
    if (input.level !== 'full' && full.length === 1 && full[0].principalId === input.principalId) {
      refuse('share.grant.owner-required')
    }
    // The account making the change, so the write can refuse a grant wider than the writer's own
    // access. pageScope has already checked the seat and the page.
    const actorId = requirePrincipal(req, { allowMember: true }).actorId
    let grant
    try {
      grant = setPageGrant({ pageId, principalId: input.principalId, level: input.level, actorId })
    } catch (error) {
      if (error instanceof GranterRefused) {
        throw new ApiError(403, error.message, { granterRole: error.granterRole }, error.code)
      }
      // PRM-084: the refusal carries the code the client maps, and the parent so the dialog can
      // point at the page the ceiling came from.
      if (error instanceof PageGrantRefused) {
        throw new ApiError(
          409,
          error.message,
          { parentRole: error.parentRole, parentPageId: error.parentPageId },
          error.code,
        )
      }
      throw error
    }
    return Response.json({ grant, people: listPageGrants(pageId) }, { status: 201 })
  })
})

const querySchema = z
  .object({ workspaceId: z.string().optional(), principalId: z.string().min(1) })
  .strict()

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req)
  const query = readQuery(req, querySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const actorId = requirePrincipal(req, { allowMember: true }).actorId
    try {
      assertCanManageGrants({ pageId, actorId })
    } catch (error) {
      if (error instanceof GranterRefused) {
        throw new ApiError(403, error.message, { granterRole: error.granterRole }, error.code)
      }
      throw error
    }
    const owner = listPageGrants(pageId).find((grant) => grant.level === 'full')
    if (owner && owner.principalId === query.principalId) refuse('share.grant.owner-required')
    if (!removePageGrant({ pageId, principalId: query.principalId }))
      conflict('share.grant.missing', 404)
    return Response.json({ people: listPageGrants(pageId) })
  })
})
