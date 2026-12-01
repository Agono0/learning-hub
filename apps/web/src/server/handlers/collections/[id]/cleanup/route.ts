/**
 * POST /api/collections/:id/cleanup?workspaceId=  { includeTrashed?: pageId[] }
 * Owner cleanup (KNW-521 rules 3, 5, 6): drops items whose page was purged, and the trashed pages
 * the owner names. Never runs by itself.
 */
import { z } from 'zod'
import { cleanupPageCollection } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { collectionId, collectionScope, guard, type IdContext } from '../../_shared'

const cleanupSchema = z
  .object({ includeTrashed: z.array(z.string().min(1).max(64)).max(2000).optional() })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const scope = collectionScope(req)
  const id = await collectionId(ctx)
  const body = await readJson(req, cleanupSchema)
  return Response.json(guard(() => cleanupPageCollection(scope, id, body)))
})
