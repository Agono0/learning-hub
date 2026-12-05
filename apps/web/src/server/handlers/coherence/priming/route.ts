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
 * What a session actually establishes: which pacer ran, when, and for how long.
 *
 * There is deliberately no field for a coherence ratio, an RMSSD or a readiness score. The studio
 * derives those from an interval stream it generates from the breath phase, so they describe the
 * pacing and not the heart, and a stored row is exactly where such a number stops being an
 * estimate. `.strict()` makes a client that still sends them fail loudly instead of being
 * silently trimmed, so the honest contract cannot drift back by accident.
 */
const primingPostSchema = z
  .object({
    protocol: z.string().min(1).max(64),
    startedAt: z.string().min(1).max(64),
    completedAt: z.string().min(1).max(64),
    durationSeconds: z.number().min(1).max(3600),
    source: z.enum(['review', 'physiology']),
  })
  .strict()

/**
 * POST /api/coherence/priming — record one completed paced-breathing session.
 * The row is append-only; the response carries it so the surface can show that the session counted.
 */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, primingPostSchema)
  const session = savePrimingSession(body)
  return Response.json({ session }, { status: 201 })
})
