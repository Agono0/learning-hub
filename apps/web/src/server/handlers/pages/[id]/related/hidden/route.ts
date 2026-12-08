/**
 * /api/pages/[id]/related/hidden (spec 04.36 PGS-471 rules 5 and 6): the relations one person hid.
 *
 * GET                  -> { hidden: [{ pageId, title, icon, noAccess }] } for the signed-in person
 * POST   { otherId }   -> 200 { ok }: hide the relation; remembered per page pair
 * DELETE ?otherId=     -> { ok }: restore it
 *
 * The person is the server-resolved principal, never a body field.
 */
import { z } from 'zod'
import {
  hideRelated,
  listHiddenRelated,
  restoreRelated,
} from '@learning-hub/db/repos/page-relations'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

type IdContext = { params: Promise<{ id: string }> }

const bodySchema = z.object({ otherId: z.string().min(1).max(80) })

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  return Response.json({
    hidden: listHiddenRelated({ workspaceId, userId: principal.actorId, pageId: id }),
  })
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const body = await readJson(req, bodySchema)
  hideRelated({ workspaceId, userId: principal.actorId, pageId: id, otherId: body.otherId })
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const otherId = new URL(req.url).searchParams.get('otherId')
  if (!otherId || otherId.length > 80) throw new ApiError(400, 'otherId is required')
  const removed = restoreRelated({ userId: principal.actorId, pageId: id, otherId })
  return Response.json({ ok: true, removed })
})
