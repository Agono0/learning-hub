/**
 * /api/canvas/[id] — read / save items+edges / delete.
 */
import { z } from 'zod'
import { logDeletion } from '@learning-hub/db/deletion-log'
import { deleteCanvas, getCanvas, updateCanvas } from '@learning-hub/db/repos/canvas'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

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
  requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const canvas = getCanvas(Number(id))
  if (!canvas) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ canvas })
})

/**
 * Every edge has to join two items on the same canvas. Until this check existed the schema asked
 * only for non-empty strings, so any id-shaped string was written verbatim - which is how an edge
 * whose source was the client's link-mode sentinel reached the row and survived a reload. Endpoints
 * are read from the patch's own items, or from the stored ones when the patch carries no items, so
 * a partial patch still validates. This is the second layer under the client fix: it fails loudly
 * instead of writing a row, and a client that sends an edge to a card that is not on the canvas now
 * gets an error rather than a silent write.
 */
function assertEdgesJoinItems(
  edges: { id: string; from: string; to: string }[],
  items: { id: string }[],
): void {
  const known = new Set(items.map((item) => item.id))
  const stray = edges.find((edge) => !known.has(edge.from) || !known.has(edge.to))
  if (stray)
    throw new ApiError(
      400,
      'edge endpoint is not an item on this canvas',
      { edge: stray },
      'canvas_edge_unknown_endpoint',
    )
}

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const canvasId = parseId(id)
  const body = await readJson(req, patchCanvasSchema)
  if (body.edges && body.edges.length > 0) {
    const existing = getCanvas(canvasId)
    if (!existing) return Response.json({ error: 'not found' }, { status: 404 })
    const items = (body.items ?? existing.items ?? []) as { id: string }[]
    assertEdgesJoinItems(body.edges, items)
  }
  const updated = updateCanvas(canvasId, body)
  if (!updated) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { capability: 'content.delete' })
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
