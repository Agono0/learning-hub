/**
 * GET  /api/collections?workspaceId=   the caller's collections with item counts (spec 05 KNW-520)
 * POST /api/collections?workspaceId=   { name, icon?, description? }; 409 when the name is taken
 */
import { z } from 'zod'
import { createPageCollection, listPageCollections } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { collectionScope, guard } from './_shared'

const createSchema = z
  .object({
    name: z.string().max(400),
    icon: z.string().max(64).nullable().optional(),
    description: z.string().max(2000).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const scope = collectionScope(req)
  return Response.json({ collections: guard(() => listPageCollections(scope)) })
})

export const POST = withRoute(async (req: Request) => {
  const scope = collectionScope(req)
  const body = await readJson(req, createSchema)
  return Response.json(
    { collection: guard(() => createPageCollection(scope, body)) },
    { status: 201 },
  )
})
