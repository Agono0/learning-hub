/**
 * Canvas view rename, move and delete (spec 05.46 KNW-593 rules 4 and 6).
 */
import { z } from 'zod'
import {
  CanvasViewError,
  deleteCanvasView,
  updateCanvasView,
} from '@learning-hub/db/repos/canvas-views'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

type Ctx = { params: Promise<{ id: string; viewId: string }> }

const patchSchema = z
  .object({
    name: z.string().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    zoom: z.number().positive().optional(),
  })
  .strict()

function mapError(err: unknown): Response {
  if (err instanceof CanvasViewError) {
    const status = err.problem === 'missing' ? 404 : err.problem === 'name-taken' ? 409 : 400
    return Response.json({ error: err.problem }, { status })
  }
  throw err
}

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { viewId } = await ctx.params
  const body = await readJson(req, patchSchema)
  try {
    return Response.json({ view: updateCanvasView(viewId, body) })
  } catch (err) {
    return mapError(err)
  }
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const { viewId } = await ctx.params
  try {
    deleteCanvasView(viewId)
    return Response.json({ ok: true })
  } catch (err) {
    return mapError(err)
  }
})
