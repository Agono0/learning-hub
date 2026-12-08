/**
 * The daily focus goal (AMB-903.4).
 *
 * GET /api/focus/goal?dailyMinutes=&blockMinutes=&restDays=&firstDayOfWeek=&tzOffset=
 * — today's progress against the learner's own goal, and the current week.
 *
 * Preferences ride the query, exactly as the streak's `minimumMinutes`,
 * `goalMinutes` and `restDays` already do (see `metrics/streak/route.ts`):
 * they live in the client settings store, so this route stores nothing and
 * two devices can never disagree about what the goal was. The numbers come
 * from session records only, so correcting a session changes the goal
 * progress without separate bookkeeping.
 *
 * `todayKey` is the learner's local date, derived from the `tzOffset` the
 * client sends (minutes east of UTC, the same convention as every other
 * dated route here). A record keeps the local date it was written with, so a
 * later time-zone change never rewrites which day a session belongs to.
 */
import { z } from 'zod'
import { listSessionRecords } from '@learning-hub/db/repos/sessions'
import { dayKey } from '@learning-hub/core/streaks'
import {
  DEFAULT_FOCUS_GOAL_SETTINGS,
  FOCUS_BLOCK_MINUTES_RANGE,
  FOCUS_GOAL_MINUTES_RANGE,
  dayGoalProgress,
  normalizeFocusGoalSettings,
  weekGoalProgress,
} from '@learning-hub/core/focus-goal'
import { readQuery, tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  dailyMinutes: z.coerce.number().int().min(0).max(FOCUS_GOAL_MINUTES_RANGE.max).optional(),
  blockMinutes: z.coerce
    .number()
    .int()
    .min(FOCUS_BLOCK_MINUTES_RANGE.min)
    .max(FOCUS_BLOCK_MINUTES_RANGE.max)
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
  const todayKey = dayKey(new Date(), tzOffsetFromQuery(req))

  // An absent parameter means "use the default", not "the goal is off": a
  // client that sends nothing gets the shipped goal, and only an explicit 0
  // turns it off.
  const settings = normalizeFocusGoalSettings({
    dailyMinutes: q.dailyMinutes ?? DEFAULT_FOCUS_GOAL_SETTINGS.dailyMinutes,
    blockMinutes: q.blockMinutes ?? DEFAULT_FOCUS_GOAL_SETTINGS.blockMinutes,
    restDays: q.restDays ? q.restDays.split(',').map((d) => Number(d)) : [],
  })

  // The caller's records only (#5493): progress against a goal is one workspace's study time.
  const records = listSessionRecords(writeScope(principal).workspaceId)

  return Response.json({
    todayKey,
    settings,
    today: dayGoalProgress({ records, todayKey, settings }),
    week: weekGoalProgress({
      records,
      todayKey,
      settings,
      firstDayOfWeek: q.firstDayOfWeek ?? 1,
    }),
  })
})
