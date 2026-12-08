/**
 * /api/palace — memory palaces: list (with loci) and create.
 * Layout shape: { rooms: { name, emoji }[] } (per schema).
 */
import { z } from 'zod'
import { createPalace, listPalaces } from '@learning-hub/db/repos/memory'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const createPalaceSchema = z.object({
  name: z.string().trim().min(1, 'name required'),
  description: z.string().nullable().optional(),
  rooms: z.array(z.object({ name: z.string(), emoji: z.string().optional() })).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const palaces = listPalaces()
  return Response.json({ palaces })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createPalaceSchema)
  const result = createPalace(writeScope(principal), {
    name: body.name,
    description: body.description ?? null,
    rooms: body.rooms,
  })
  return Response.json({ ok: true, palace: result.palace, items: result.items }, { status: 201 })
})
