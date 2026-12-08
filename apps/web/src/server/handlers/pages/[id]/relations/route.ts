/**
 * /api/pages/[id]/relations (spec 04.36 PGS-473): pinned related pages.
 *
 * POST   { otherId, oneWay? } -> 201 { ok }. Symmetric unless oneWay. Refusals carry a code:
 *        400 { code: 'self' } (a page is not related to itself), 404 { code: 'not-found' } (either
 *        page is missing from this workspace), 409 { code: 'exists' }, and 409 { code: 'limit' }
 *        at the 30 pins a page can hold (rule 4).
 * DELETE ?otherId=            -> { ok }. Removes the pin only; links and tags stay (rule 5).
 *
 * The pin is logged in the page audit as ids only (rule 7).
 */
import { z } from 'zod'
import { pinRelation, unpinRelation } from '@learning-hub/db/repos/page-relations'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type IdContext = { params: Promise<{ id: string }> }

const postSchema = z.object({
  otherId: z.string().min(1).max(80),
  oneWay: z.boolean().optional(),
})

const STATUS = { self: 400, 'not-found': 404, exists: 409, limit: 409 } as const

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const body = await readJson(req, postSchema)
  const result = pinRelation({
    workspaceId,
    pageId: id,
    otherId: body.otherId,
    oneWay: body.oneWay,
    actorId: principal.actorId,
  })
  if (!result.ok) {
    return Response.json({ ok: false, code: result.problem }, { status: STATUS[result.problem] })
  }
  return Response.json({ ok: true }, { status: 201 })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const otherId = new URL(req.url).searchParams.get('otherId')
  if (!otherId || otherId.length > 80) throw new ApiError(400, 'otherId is required')
  const removed = unpinRelation({ workspaceId, pageId: id, otherId, actorId: principal.actorId })
  if (!removed) return Response.json({ ok: false, code: 'not-found' }, { status: 404 })
  return Response.json({ ok: true })
})
