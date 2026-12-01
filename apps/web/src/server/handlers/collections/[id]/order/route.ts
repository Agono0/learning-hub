/**
 * PUT /api/collections/:id/order?workspaceId=  { pageId, toIndex } moves one page, or { order } sets
 * the whole order and must be a permutation of the current one (KNW-520 rule 3).
 */
import { z } from 'zod'
import { reorderPageCollection } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { collectionId, collectionScope, guard, type IdContext } from '../../_shared'

const orderSchema = z.union([
  z
    .object({ pageId: z.string().min(1).max(64), toIndex: z.number().int().min(0).max(100_000) })
    .strict(),
  z.object({ order: z.array(z.string().min(1).max(64)).max(2000) }).strict(),
])

export const PUT = withRoute(async (req: Request, ctx: IdContext) => {
  const scope = collectionScope(req)
  const id = await collectionId(ctx)
  const change = await readJson(req, orderSchema)
  return Response.json({ order: guard(() => reorderPageCollection(scope, id, change)) })
})
