/**
 * /api/collections (spec 05.39 KNW-520, migration 198): the manual collections
 * sidebar list.
 *
 * GET  ?workspaceId -> { collections } in the order the owner arranged them,
 *      each with its live item count.
 * POST { name, icon?, description? } -> 201 { ok, collection }, or
 *      200 { ok, collection, existing: true } when the case-folded name is
 *      already the owner's (rule 1: a second attempt opens the existing list).
 *      400 with { code: 'empty_name' | 'name_too_long' | 'description_too_long' }.
 *
 * Identity is the server-resolved principal, never a body field: the owner of a
 * collection is the actor who created it, so two principals in one workspace
 * never see each other's lists (KNW-520 rule 8).
 */
import { z } from 'zod'
import * as collectionsRepo from '@learning-hub/db/repos/collections'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const postSchema = z.object({
  name: z.string().min(1).max(400),
  icon: z.string().max(40).nullable().optional(),
  description: z.string().max(4000).nullable().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { workspaceId })
  return Response.json({
    collections: collectionsRepo.listCollections({ workspaceId, ownerId: principal.actorId }),
  })
})

export const POST = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const body = await readJson(req, postSchema)
  const result = collectionsRepo.createCollection({ workspaceId, ownerId: principal.actorId }, body)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 400 })
  return Response.json(
    { ok: true, collection: result.collection, existing: result.existing === true },
    { status: result.existing ? 200 : 201 },
  )
})
