import { z } from 'zod'
import { listPrimingSessions, primingSummary, savePrimingSession } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/**
 * GET /api/coherence/priming — the priming history a surface shows next to the studio:
 * how many sessions are recorded, the newest one, and the last few rows.
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const asked = Number.parseInt(new URL(req.url).searchParams.get('limit') ?? '', 10)
  const limit = Number.isFinite(asked) ? asked : 10
  const summary = primingSummary()
  return Response.json({ ...summary, sessions: listPrimingSessions(limit) })
})

/**
 * The metrics the studio computes are derived from the inter-beat intervals of one breathing
 * session. They are stored as written and never treated as a clinical reading, so the schema
 * holds them to the ranges the engine itself can produce.
 */
const metricsSchema = z.object({
  meanIbiMs: z.number().min(200).max(3000),
  heartRateBpm: z.number().min(20).max(250),
  rmssd: z.number().min(0).max(1000),
  sdnn: z.number().min(0).max(1000),
  pnn50: z.number().min(0).max(100),
  coherenceRatio: z.number().min(0).max(1),
  coherenceTier: z.enum(['low', 'moderate', 'high']),
  autonomicState: z.enum([
    'sympathetic_stress',
    'balanced_readiness',
    'deep_parasympathetic',
    'fatigued',
  ]),
  cognitiveReadinessScore: z.number().int().min(0).max(100),
})

const primingPostSchema = z.object({
  protocol: z.string().min(1).max(64),
  startedAt: z.string().min(1).max(64),
  completedAt: z.string().min(1).max(64),
  durationSeconds: z.number().min(1).max(3600),
  source: z.enum(['review', 'physiology']),
  metrics: metricsSchema,
})

/**
 * POST /api/coherence/priming — record one completed priming session.
 * The row is append-only; the response carries the stored row so the surface can show that the
 * session counted.
 */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, primingPostSchema)
  const session = savePrimingSession({
    protocol: body.protocol,
    startedAt: body.startedAt,
    completedAt: body.completedAt,
    durationSeconds: body.durationSeconds,
    source: body.source,
    metrics: body.metrics,
  })
  return Response.json({ session }, { status: 201 })
})
