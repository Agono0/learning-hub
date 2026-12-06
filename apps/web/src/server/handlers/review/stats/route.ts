/**
 * /api/review/stats — true retention (from the append-only revlog via
 * v_true_retention), today's review counts, and the 30-day due forecast.
 *
 * All aggregations come from the shared stats repo (packages/db repos/stats)
 * so the web app, headless server, MCP and CLI answer identically. Wrapped in
 * the ApiError envelope (TD-08) — was the last bare-JSON route, so every
 * /api route now fails with the same error shape.
 */
import {
  getDueForecast,
  getTodayReviewTallies,
  getTrueRetention,
} from '@learning-hub/db/repos/stats'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** GET /api/review/stats — retention, today's tallies, 30-day forecast. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const retention = getTrueRetention()
  const today = getTodayReviewTallies()
  const forecast = getDueForecast()

  return Response.json({
    trueRetention: retention,
    today: {
      day: today.day,
      reviews: today.reviews,
      correct: today.correct,
      avgTimeMs: today.avgTimeMs,
    },
    forecast,
  })
})
