/**
 * /api/canvas/[id] — read / save items+edges / delete.
 */
import { z } from 'zod'
import { logDeletion } from '@learning-hub/db/deletion-log'
import { deleteCanvas, getCanvas, updateCanvas } from '@learning-hub/db/repos/canvas'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** One draggable board element, as produced by the canvas page. */
const canvasItemSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['note', 'card', 'excerpt']),
  text: z.string(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
})

/** One directed connection between two canvas items. */
const canvasEdgeSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().optional(),
})

const patchCanvasSchema = z.object({
  title: z.string().optional(),
  items: z.array(canvasItemSchema).optional(),
  edges: z.array(canvasEdgeSchema).optional(),
})

function parseId(id: string): number {
  const canvasId = Number(id)
  if (!Number.isInteger(canvasId) || canvasId <= 0) throw new ApiError(400, 'invalid id')
  return canvasId
}

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const canvas = getCanvas(Number(id))
  if (!canvas) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ canvas })
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const canvasId = parseId(id)
  const body = await readJson(req, patchCanvasSchema)
  const updated = updateCanvas(canvasId, body)
  if (!updated) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const canvasId = parseId(id)
  // HIS-073: canvas deletes are hard deletes with no trash entry, so the row is permanent.
  const existing = getCanvas(canvasId)
  deleteCanvas(canvasId)
  if (existing) {
    logDeletion({
      itemType: 'canvas',
      itemId: id,
      title: existing.title ?? 'Untitled canvas',
      permanent: true,
    })
  }
  return Response.json({ ok: true })
})
