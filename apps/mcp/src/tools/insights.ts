/**
 * Learning insights MCP tools — the same cross-metric correlations the
 * Analytics page shows, so an assistant reads the app's own statement and
 * caveat instead of inventing a relationship of its own.
 *
 * 1. insights_report: the six stored correlations (sleep, sleep quality,
 *    exercise and mood against retention; focus against reviews; sleep against
 *    focus) over the last 60 local days, with the numbers behind each one.
 */
import {
  TZ_OFFSET_MAX,
  TZ_OFFSET_MIN,
} from '@learning-hub/core/platform-api-envelope'
import { z } from 'zod'
import { computeLearningInsights } from '@learning-hub/core'
import { loadInsightInput } from '@learning-hub/db'
import { json, tool, type RegisteredTool } from '../tool-kit'

export const insightsTools: RegisteredTool[] = [
  tool(
    'insights_report',
    "Read-only: the learner's cross-metric learning correlations over the last 60 local days — sleep, sleep quality, exercise and mood against daily retention, focus minutes against reviews done, and sleep against focus minutes. Returns the app's own statement and caveat for each pair, plus n, r, a p value, a rank correlation and a confidence band. These are correlations on the days the learner happened to log, not causal findings: report the statement and caveat as given, say plainly when n is small, and never add a cause or a recommendation of your own.",
    {
      tzOffset: z
        .number()
        .int()
        .min(TZ_OFFSET_MIN)
        .max(TZ_OFFSET_MAX)
        .optional()
        .describe('Minutes from Date#getTimezoneOffset(); -120 for UTC+2. Omit for UTC.'),
      windowDays: z.number().int().min(7).max(365).optional(),
      includeNextDaySleep: z
        .boolean()
        .optional()
        .describe(
          "Also report the one-day-shifted pair: sleep on a night against the next day's retention.",
        ),
    },
    (args) => {
      const input = loadInsightInput({ tzOffset: args.tzOffset, windowDays: args.windowDays })
      const report = computeLearningInsights(input, {
        includeNextDaySleep: args.includeNextDaySleep,
      })
      return json({ ok: true, ...report })
    },
  ),
]
