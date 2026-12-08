/**
 * /api/spatial/attempts: the mental rotation practice log (SPR-301).
 *
 * GET  `?limit=` returns the newest attempts first, default 50, at most 200.
 * POST records one answered trial and answers 201 with the stored row.
 * The server stores what the studio measured. It does not re-derive correctness.
 */
import { z } from 'zod'
import {
  listSpatialAttempts,
  recordSpatialAttempt,
  SPATIAL_HISTORY_LIMIT,
} from '@learning-hub/db/repos/spatial-attempts'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(SPATIAL_HISTORY_LIMIT),
})

const bodySchema = z.object({
  trialId: z.string().min(1).max(120),
  userResponseCongruent: z.boolean(),
  isCorrect: z.boolean(),
  reactionTimeMs: z
    .number()
    .min(0)
    .max(10 * 60 * 1000),
  angularDisparityDeg: z.number().min(0).max(360),
})

const toWire = (r: ReturnType<typeof recordSpatialAttempt>) => ({
  id: r.id,
  trialId: r.trialId,
  userResponseCongruent: r.userResponseCongruent,
  isCorrect: r.isCorrect,
  reactionTimeMs: r.reactionTimeMs,
  angularDisparityDeg: r.angularDisparityDeg,
  timestamp: Date.parse(r.createdAt),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { limit } = readQuery(req, querySchema)
  return Response.json({ attempts: listSpatialAttempts(limit).map(toWire) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  return Response.json({ ok: true, attempt: toWire(recordSpatialAttempt(body)) }, { status: 201 })
})
