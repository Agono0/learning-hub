/**
 * /api/review/heatmap — the review heatmap's day series for one range.
 *
 * GET ?range=year|month|week (default year)
 *
 * The window is computed in core (`reviewHeatmapWindow`) and the read is bounded
 * by its two day keys, so a 53-week year is one range query over
 * `v_daily_reviews` instead of every review ever logged, filtered in the browser.
 * That view buckets a review by its UTC day and already drops undone reviews
 * (ADR 0004), which is the same bucket every other review stat uses — so the
 * graph cannot disagree with the retention and XP numbers beside it. The handler
 * returns `today` with the rows: the grid is built from the server's day, never
 * from the browser's clock, so cells and counts always describe the same days.
 *
 * The summary carries the three numbers that make the shades mean something:
 * days with activity, the longest run of consecutive days, and the busiest day.
 */
import { z } from 'zod'
import {
  aggregateMetricDays,
  reviewHeatmapRangeSchema,
  reviewHeatmapWindow,
} from '@learning-hub/core/metrics'
import { dayKey } from '@learning-hub/core/streaks'
import { dailyReviewsBetween, reviewHistoryDepth } from '@learning-hub/db/repos/stats'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  range: reviewHeatmapRangeSchema.default('year'),
})

/** GET /api/review/heatmap?range=year|month|week — per-day review counts for the range. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { range } = readQuery(req, querySchema)
  const today = dayKey(new Date())
  const window = reviewHeatmapWindow(range, today)
  const days = dailyReviewsBetween({ fromDay: window.from, toDay: window.to }).map((row) => ({
    day: row.day,
    count: row.reviews,
  }))
  const summary = aggregateMetricDays(days.map((d) => ({ day: d.day, value: d.count })))

  return Response.json({
    range,
    today,
    from: window.from,
    to: window.to,
    days,
    summary: {
      total: summary.total,
      activeDays: summary.activeDays,
      longestRun: summary.longestStreak,
      currentStreak: summary.currentStreak,
      busiestDay: summary.maxDay ? { day: summary.maxDay.day, count: summary.maxDay.value } : null,
    },
    /** Lifetime depth of the review history, so an empty grid can be read honestly. */
    history: reviewHistoryDepth(),
  })
})
