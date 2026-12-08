/**
 * /api/collections/[id]/share (spec 05.39 KNW-522): a role on the LIST.
 *
 * GET    -> { shares }: who currently has the list, and with which role.
 * PUT    { principalKind, principalId, role } -> { ok }: `view` or `edit`
 *          membership and order of the list. Neither role grants access to the
 *          notes in it (rule 1), which is why a share is never a note grant.
 *          400 { code: 'invalid_role' | 'invalid_principal' }.
 * DELETE ?principalKind=&principalId= -> { ok }: revoking takes effect at once
 *          (rule 4).
 */
import { z } from 'zod'
import * as collectionsRepo from '@learning-hub/db/repos/collections'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'sharing.invite',
} as const

type IdContext = { params: Promise<{ id: string }> }

const putSchema = z.object({
  principalKind: z.enum(['user', 'link']),
  principalId: z.string().min(1).max(320),
  role: z.enum(['view', 'edit']),
})

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'sharing.invite')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const scope = { workspaceId, ownerId: principal.actorId }
  const view = collectionsRepo.getCollection(scope, id)
  if (!view) return Response.json({ ok: false, error: { code: 'not_found' } }, { status: 404 })
  return Response.json({ ok: true, shares: collectionsRepo.listShares(scope, id) })
})

export const PUT = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'sharing.invite')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const body = await readJson(req, putSchema)
  const result = collectionsRepo.shareCollection(
    { workspaceId, ownerId: principal.actorId },
    id,
    body,
  )
  if (!result.ok) {
    const status = result.error.code === 'not_found' ? 404 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'sharing.invite')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const url = new URL(req.url)
  const principalKind = url.searchParams.get('principalKind') ?? ''
  const principalId = url.searchParams.get('principalId') ?? ''
  const result = collectionsRepo.revokeShare({ workspaceId, ownerId: principal.actorId }, id, {
    principalKind,
    principalId,
  })
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true })
})
