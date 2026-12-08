/**
 * Study streak and weekly goal (AMB-903).
 *
 * GET /api/metrics/streak?tzOffset=N&minimumMinutes=&goalMinutes=&restDays=6,7&firstDayOfWeek=
 * — current + longest streak (with the longest run's dates for the card
 * tooltip, rule 7), whether today already counts (rule 6), and this
 * week's goal progress (rule 3). The streak always derives from session
 * records, so corrections change it without separate bookkeeping (rule
 * 4). Preferences ride the query because they live in the client
 * settings store; defaults are the AMB values (10 minutes, 150 per week).
 */
import { z } from 'zod'
import { listSessionRecords } from '@learning-hub/db/repos/sessions'
import {
  computeDayStreak,
  weeklyGoalProgress,
  STREAK_MINIMUM_MINUTES_DEFAULT,
} from '@learning-hub/core/focus/day-streak'
import { dayKey } from '@learning-hub/core/streaks'
import { readQuery, tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  minimumMinutes: z.coerce
    .number()
    .min(1)
    .max(24 * 60)
    .optional(),
  goalMinutes: z.coerce
    .number()
    .min(1)
    .max(7 * 24 * 60)
    .optional(),
  restDays: z
    .string()
    .regex(/^$|^[1-7](,[1-7]){0,6}$/)
    .optional(),
  firstDayOfWeek: z.coerce.number().int().min(1).max(7).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const tz = tzOffsetFromQuery(req)
  const todayKey = dayKey(new Date(), tz)
  const firstDayOfWeek = q.firstDayOfWeek ?? 1
  const restDays = q.restDays ? q.restDays.split(',').map((d) => Number(d)) : []
  // The caller's records only (#5493): a streak or a weekly goal that counted another workspace's
  // sessions would report a run the person did not have.
  const records = listSessionRecords(writeScope(principal).workspaceId)
  return Response.json({
    streak: computeDayStreak(records, {
      todayKey,
      minimumMinutes: q.minimumMinutes ?? STREAK_MINIMUM_MINUTES_DEFAULT,
      restDays,
    }),
    weeklyGoal: weeklyGoalProgress(records, {
      todayKey,
      firstDayOfWeek,
      goalMinutes: q.goalMinutes ?? 150,
    }),
  })
})
