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
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** GET /api/review/stats — retention, today's tallies, 30-day forecast. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // The caller's workspace, not the install's totals (#7089): every number below is a count of rows
  // somebody owns, and a route that answers for the whole install tells one workspace about another's
  // reviews. Retention was the last one still answering install-wide, because `v_true_retention` has
  // no workspace column to filter on; it is scoped now that migration 786 has backfilled
  // `revlog.workspace_id`, and `getTrueRetention` applies the view's own aggregate to the caller's
  // rows (#7771).
  const scope = writeScope(principal)
  const retention = getTrueRetention({ scope })
  const today = getTodayReviewTallies({ scope })
  const forecast = getDueForecast({ scope })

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
