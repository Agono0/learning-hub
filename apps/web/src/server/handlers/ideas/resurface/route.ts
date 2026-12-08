/**
 * /api/ideas/resurface — the ideas that most need attention (IDE-110).
 *
 * Wraps the core selector (`ideasToResurface`) so every host gets the same
 * answer: project-stage ideas are excluded, a score of 0.5 or above is not
 * stale enough, and the most decayed come first. `GET /api/ideas/resurface`
 * returns up to `limit` (1-20, default 5) ideas with their live score.
 */
import { z } from 'zod'
import { incubatorScore } from '@learning-hub/core/ideas'
import { listIdeasToResurface } from '@learning-hub/db/repos/ideas'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const today = new Date()
  const rows = listIdeasToResurface(today, q.limit ?? 5)
  return Response.json({
    ok: true,
    threshold: 0.5,
    ideas: rows.map((idea) => ({ ...idea, score: incubatorScore(idea, today) })),
  })
})
