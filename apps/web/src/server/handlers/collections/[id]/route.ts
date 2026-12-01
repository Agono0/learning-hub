/**
 * GET    /api/collections/:id?workspaceId=   the collection and its rows in stored order; pages the
 *        caller cannot read are counted, never named; purged ones are listed in view.removed
 * PATCH  /api/collections/:id?workspaceId=   { name?, icon?, description? }
 * DELETE /api/collections/:id?workspaceId=   deletes the list only, never a page (KNW-520 rule 6)
 * Another owner's collection answers 404.
 */
import { z } from 'zod'
import { deletePageCollection, getPageCollection, updatePageCollection } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { collectionId, collectionScope, guard, type IdContext } from '../_shared'

const patchSchema = z
  .object({
    name: z.string().max(400).optional(),
    icon: z.string().max(64).nullable().optional(),
    description: z.string().max(2000).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const scope = collectionScope(req)
  const id = await collectionId(ctx)
  return Response.json({ collection: guard(() => getPageCollection(scope, id)) })
})

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const scope = collectionScope(req)
  const id = await collectionId(ctx)
  const body = await readJson(req, patchSchema)
  return Response.json({ collection: guard(() => updatePageCollection(scope, id, body)) })
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const scope = collectionScope(req)
  const id = await collectionId(ctx)
  guard(() => deletePageCollection(scope, id))
  return Response.json({ deleted: true })
})
