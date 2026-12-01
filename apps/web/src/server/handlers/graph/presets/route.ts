/**
 * Graph presets (spec 05.22 KNW-363; route named in the spec).
 *
 * GET  /api/graph/presets?workspaceId=   the caller's presets plus workspace-shared ones.
 * POST /api/graph/presets?workspaceId=   { name, filter, groups?, depth?, direction?, display?,
 *   layoutSeed? }  Saves the current view as a named preset. Names are 1 to 60 characters, unique
 *   per person; an owner keeps at most 30. The owner is the server's local actor, never a value
 *   from the body.
 */
import { z } from 'zod'
import { createGraphPreset, listGraphPresets } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { GRAPH_ACTOR_ID, mapProblem, pageScope } from '../_shared'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z
  .object({
    name: z.string().max(200),
    filter: z.unknown(),
    groups: z.unknown().optional(),
    depth: z.number().int().optional(),
    direction: z.string().optional(),
    display: z.record(z.string(), z.unknown()).optional(),
    layoutSeed: z.string().max(64).nullish(),
    scope: z.enum(['personal', 'workspace']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  return Response.json({ presets: listGraphPresets(workspaceId, GRAPH_ACTOR_ID) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const body = await readJson(req, bodySchema)
  try {
    const preset = createGraphPreset({
      workspaceId,
      ownerId: GRAPH_ACTOR_ID,
      name: body.name,
      filter: body.filter,
      groups: body.groups,
      depth: body.depth,
      direction: body.direction,
      display: body.display,
      layoutSeed: body.layoutSeed ?? null,
      scope: body.scope,
    })
    return Response.json({ preset }, { status: 201 })
  } catch (err) {
    mapProblem(err)
  }
})
