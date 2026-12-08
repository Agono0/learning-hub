/**
 * /api/collections/[id] (spec 05.39 KNW-520/521): one collection.
 *
 * GET    -> { collection, items, hiddenCount, removedCount } through the
 *          reader's own note access: a note the reader cannot read is one
 *          counted line with no title (KNW-521 rules 1 and 7), a trashed note
 *          stays listed dimmed (rule 2), and a purged note waits for the
 *          owner's cleanup (rule 6).
 * PATCH  { name?, icon?, description?, beforeId?, afterId? } -> { ok, collection }:
 *          rename (unique per owner, rule 1), description (rule 7) and the
 *          sidebar drag reorder (rule 3).
 * DELETE -> { ok }: tombstones the list and its items. Notes are never
 *          touched (rule 6).
 *
 * 404 for a missing, tombstoned or other-owner list.
 */
import { z } from 'zod'
import * as collectionsRepo from '@learning-hub/db/repos/collections'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

type IdContext = { params: Promise<{ id: string }> }

const patchSchema = z.object({
  name: z.string().min(1).max(400).optional(),
  icon: z.string().max(40).nullable().optional(),
  description: z.string().max(4000).nullable().optional(),
  beforeId: z.string().max(80).optional(),
  afterId: z.string().max(80).optional(),
})

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const view = collectionsRepo.getCollection({ workspaceId, ownerId: principal.actorId }, id)
  if (!view) return Response.json({ ok: false, error: { code: 'not_found' } }, { status: 404 })
  return Response.json({ ok: true, ...view })
})

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const body = await readJson(req, patchSchema)
  const result = collectionsRepo.updateCollection(
    { workspaceId, ownerId: principal.actorId },
    id,
    body,
  )
  if (!result.ok) {
    const status = result.error.code === 'not_found' ? 404 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json({ ok: true, collection: result.collection })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const result = collectionsRepo.deleteCollection({ workspaceId, ownerId: principal.actorId }, id)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true })
})
