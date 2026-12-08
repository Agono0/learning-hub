/**
 * /api/dual-coding/sketches: the drawing saved with a dual coded card (SPR-504).
 *
 * GET  `?cardId=` returns the newest sketch for that card, or `{ sketch: null }`.
 * POST stores `{ cardId?, concept, elements }` and answers 201.
 */
import { z } from 'zod'
import {
  getDualCodingSketchForCard,
  saveDualCodingSketch,
} from '@learning-hub/db/repos/dual-coding-sketches'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({ cardId: z.coerce.number().int().positive() })

const bodySchema = z.object({
  cardId: z.number().int().positive().optional(),
  concept: z.string().trim().min(1).max(300),
  elements: z.array(z.unknown()).min(1).max(500),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { cardId } = readQuery(req, querySchema)
  return Response.json({ sketch: getDualCodingSketchForCard(cardId) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  return Response.json({ ok: true, sketch: saveDualCodingSketch(body) }, { status: 201 })
})
