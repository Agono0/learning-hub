/**
 * POST   /api/collections/:id/items?workspaceId=  { pageId }  add at the end; `added` is false when
 *        the page was already there (KNW-520 rule 5); 409 at 2000 pages
 * DELETE /api/collections/:id/items?workspaceId=&pageId=  drop one page, the rest keep their order
 */
import { z } from 'zod'
import { addPageCollectionItem, removePageCollectionItem } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { collectionId, collectionScope, guard, type IdContext } from '../../_shared'

const addSchema = z.object({ pageId: z.string().min(1).max(64) }).strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const scope = collectionScope(req)
  const id = await collectionId(ctx)
  const { pageId } = await readJson(req, addSchema)
  return Response.json(guard(() => addPageCollectionItem(scope, id, pageId)))
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const scope = collectionScope(req)
  const id = await collectionId(ctx)
  const pageId = new URL(req.url).searchParams.get('pageId')
  if (!pageId || pageId.length > 64) throw new ApiError(400, 'pageId is required')
  return Response.json(guard(() => removePageCollectionItem(scope, id, pageId)))
})
