/**
 * /api/world/plots — Plant and query trees in the 3D Low-Poly Forest world.
 */
import { queryLimit } from '@/lib/query-params'
import { z } from 'zod'
import {
  addForestPlot,
  countForestPlots,
  getForestPlots,
  getUserAvatar,
} from '@learning-hub/db/repos/world'
import { plotSpiralPosition } from '@learning-hub/core/world'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const addPlotSchema = z.object({
  treeType: z.string().min(1),
  growthStage: z.enum(['sapling', 'growing', 'mature', 'withered']).optional(),
  posX: z.number().optional(),
  posY: z.number().optional(),
  posZ: z.number().optional(),
  focusSessionId: z.string().nullable().optional(),
  durationMinutes: z.number().int().positive().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const userId = worldUserId(principal)
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 100, 200)
  const plots = getForestPlots(userId, limit)

  return Response.json({
    ok: true,
    plots,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const userId = worldUserId(principal)
  const body = await readJson(req, addPlotSchema)
  const avatar = getUserAvatar(userId)

  // Validation: Ensure tree species is unlocked
  if (!avatar.unlockedTrees.includes(body.treeType)) {
    return Response.json(
      { ok: false, error: `Tree species ${body.treeType} is not unlocked` },
      { status: 400 },
    )
  }

  // If coordinates not specified, place on the spiral. The index counts ALL plots (ECO-605), and
  // the spiral skips the pond and the lantern posts (spec 07/MKT-40204).
  const { x: defaultX, z: defaultZ } = plotSpiralPosition(countForestPlots(userId))

  const plot = addForestPlot({
    userId,
    treeType: body.treeType,
    growthStage: body.growthStage ?? 'mature',
    posX: body.posX ?? defaultX,
    posY: body.posY ?? 0,
    posZ: body.posZ ?? defaultZ,
    focusSessionId: body.focusSessionId,
    durationMinutes: body.durationMinutes ?? 25,
  })

  return Response.json({
    ok: true,
    plot,
  })
})
