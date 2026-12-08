/**
 * GET /api/insights?tzOffset=-120 — cross-metric learning correlations over the
 * last 60 days: sleep, exercise, mood and focus joined against daily review
 * outcomes. The daily series come from `loadInsightInput`
 * (`packages/db/src/repos/insights.ts`), which the MCP `insights_report` tool and
 * the CLI `insights` command call too, so all three report the same numbers for
 * the same days; the pure math stays in `packages/core/src/insights.ts`.
 *
 * `tzOffset` follows Date#getTimezoneOffset() (minutes to add to local time to
 * get UTC, -120 for UTC+2). A missing or invalid value means UTC. One offset
 * is applied to all 60 days, so a daylight saving change inside the window
 * can move a boundary-hour review onto the neighbouring day. That limit is
 * accepted and documented here rather than modelled.
 */
import { computeLearningInsights } from '@learning-hub/core/insights'
import { MIN_MATURE_REVIEWS_PER_DAY, loadInsightInput } from '@learning-hub/db/repos/insights'
import { requirePrincipal } from '@/lib/auth'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'insights.read' } as const

/**
 * A day's retention is only reported when at least this many mature reviews
 * (revlog state >= 2) happened that day. The floor lives with the series in
 * `repos/insights`; re-exported here because this route was its first home.
 */
export { MIN_MATURE_REVIEWS_PER_DAY }

export const GET = withRoute(async (req: Request) => {
  // Personal logs: the owner is the verified session's actor, never a query field. A scoped API key
  // holds `insights.read` only if its scopes name it.
  const principal = requirePrincipal(req, { capability: 'insights.read' })
  const input = loadInsightInput({
    tzOffset: tzOffsetFromQuery(req),
    // The caller's focus records only (#5493); the sleep, mood and review series are already read
    // through this install's own tables.
    workspaceId: writeScope(principal).workspaceId,
  })
  return Response.json({ ok: true, ...computeLearningInsights(input) })
})
