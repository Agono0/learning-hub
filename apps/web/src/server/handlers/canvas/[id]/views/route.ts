/**
 * Canvas views (spec 05.46 KNW-593): list and create bookmarked views of
 * a board. The board id comes from the route; names and the 20-view cap
 * are enforced by the repo.
 */
import { z } from 'zod'
import {
  CanvasViewError,
  createCanvasView,
  listCanvasViews,
} from '@learning-hub/db/repos/canvas-views'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

type Ctx = { params: Promise<{ id: string }> }

const createSchema = z
  .object({
    name: z.string(),
    x: z.number(),
    y: z.number(),
    zoom: z.number().positive(),
  })
  .strict()

function canvasId(raw: string): number | null {
  const n = Number(raw)
  return Number.isInteger(n) && n > 0 ? n : null
}

function problemStatus(problem: string): number {
  return problem === 'cap' || problem === 'name-taken' ? 409 : 400
}

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'content.read' })
  const id = canvasId((await ctx.params).id)
  if (id === null) return Response.json({ error: 'Invalid canvas id' }, { status: 400 })
  return Response.json({ views: listCanvasViews(id) })
})

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const id = canvasId((await ctx.params).id)
  if (id === null) return Response.json({ error: 'Invalid canvas id' }, { status: 400 })
  const body = await readJson(req, createSchema)
  try {
    const view = createCanvasView({ canvasId: id, ...body })
    return Response.json({ view }, { status: 201 })
  } catch (err) {
    if (err instanceof CanvasViewError) {
      return Response.json({ error: err.problem }, { status: problemStatus(err.problem) })
    }
    throw err
  }
})
