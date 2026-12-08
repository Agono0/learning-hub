/**
 * One graph preset (spec 05.22 KNW-363 rule 6: the modified marker's update action).
 *
 * PATCH  /api/graph/presets/[id]?workspaceId=  owner-only edit; on a shared preset the new state
 *   is what the workspace sees on save (KNW-364 rule 1).
 * DELETE /api/graph/presets/[id]?workspaceId=  owner-only; copies others made survive (rule 6).
 */
import { z } from 'zod'
import {
  deleteGraphPreset,
  updateGraphPreset,
} from '@learning-hub/db/repos/graph-presets'
import { readJson, withRoute } from '@/lib/api'
import { routeId, type IdContext } from '../../../pages/_collab'
import { mapProblem, pageScope } from '../../_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const bodySchema = z
  .object({
    name: z.string().max(200).optional(),
    filter: z.unknown().optional(),
    groups: z.unknown().optional(),
    depth: z.number().int().optional(),
    direction: z.string().optional(),
    display: z.record(z.string(), z.unknown()).optional(),
    layoutSeed: z.string().max(64).nullish(),
  })
  .strict()

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const id = await routeId(ctx)
  const body = await readJson(req, bodySchema)
  try {
    const preset = updateGraphPreset(id, principal.actorId, workspaceId, body)
    return Response.json({ preset })
  } catch (err) {
    mapProblem(err)
  }
})

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const id = await routeId(ctx)
  try {
    // The id resolves only in the workspace the request names (#8203): a preset in another workspace
    // answers the same 404 a missing one does, before anything is deleted.
    deleteGraphPreset(id, principal.actorId, workspaceId)
    return new Response(null, { status: 204 })
  } catch (err) {
    mapProblem(err)
  }
})
