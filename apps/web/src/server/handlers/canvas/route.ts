/**
 * /api/canvas — freeform JSON canvases (items + edges), full CRUD.
 */
import { z } from 'zod'
import { createCanvas, listCanvases } from '@learning-hub/db/repos/canvas'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const createCanvasSchema = z.object({
  title: z.string().optional(),
  scope: z.string().optional(),
  scopeId: z.number().int().positive().optional(),
})

/** The caller's canvases. Identity comes first: the list is somebody's own work. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const rows = listCanvases({ limit: 50 })
  return Response.json({ canvases: rows })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createCanvasSchema)
  const canvas = createCanvas({
    title: body.title,
    scope: body.scope,
    scopeId: body.scopeId,
  })
  return Response.json({ ok: true, canvas })
})
