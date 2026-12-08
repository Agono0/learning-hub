/**
 * Tasks handlers batch D (S3-19) — schedule read.
 *
 * GET /api/tasks-schedule?days=N&zone=<IANA>&dayStartHour=0..6&from=YYYY-MM-DD
 * — the 30-day timeline data S3-26 renders: one row per day carrying blocks
 * SIZED by estimate (`estimateMs` on each block; tracked time for the day rides
 * along), the deadline flags (tasks whose S3-63 hard deadline lands that day),
 * and the study-calendar figures for the day: cards due, the timed sessions that
 * collide, and what was missed.
 *
 * The day a task belongs to is the learner's study day, not the UTC one. The
 * page resolves the zone and the day-start hour from the calendar settings and
 * passes them; every day key here is calendar arithmetic on that day
 * (`packages/core/src/study-calendar`), so a Cairo learner at 00:30 sees their
 * own day first instead of yesterday, and a learner west of UTC does not find
 * today's work already overdue.
 *
 * `from` (or `lookback`, its relative form) lets a surface open on a day before
 * today, so work missed yesterday is shown on the day it was missed rather than
 * only in a separate list.
 */
import { listTaskItems, sumTimeLogs } from '@learning-hub/db/repos/tasks'
import { cards } from '@learning-hub/db/schema/01-content'
import { userSettings } from '@learning-hub/db/schema/10-ai-canvas-chat'
import {
  addDaysToDayKey,
  clampDayStartHour,
  diffDayKeys,
  resolveZone,
} from '@learning-hub/core/time-prefs/zone'
import {
  BACKLOG_HORIZON_DAYS,
  buildStudyCalendar,
  daysLate,
  planBacklog,
  studyDayKey,
  studyDayKeys,
  taskDayKey,
} from '@learning-hub/core/study-calendar/index'
import { DEFAULT_STUDY_CAPACITY } from '@learning-hub/core/planner/capacity'
import { and, eq, gte, lte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { writeScope } from '@/server/write-scope'
import { z } from 'zod'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(30),
  /** IANA zone from the calendar settings. Missing means UTC, which is what an old client had. */
  zone: z.string().min(1).max(64).optional(),
  /** Hour a study day starts, 0 to 6 (the settings' own range). */
  dayStartHour: z.coerce.number().int().min(0).max(6).optional(),
  /** First day of the range; defaults to `lookback` days before the learner's today. */
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  /** Days of the past to show before today, 0 to 7. A surface that shows yesterday sends 1. */
  lookback: z.coerce.number().int().min(0).max(7).default(0),
})

/** One open task row, as the repo returns it. */
type TaskRow = ReturnType<typeof listTaskItems>[number]

/** The day a task sits on, from core: due date, study day of its due instant, or deadline. */
function anchorDay(task: TaskRow, zone: string, dayStartHour: number): string | null {
  return taskDayKey(task, zone, dayStartHour)
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // The cards this route counts belong to one workspace, and until now the query did not say so: the
  // handler resolved the caller and then read every card in the install, so the study calendar of a
  // seat in one workspace showed the due cards of another (#7802). A null scope matches the install's
  // own rows, which is what a caller with no workspace is.
  const scope = writeScope(principal)
  const q = readQuery(req, querySchema)
  const zone = resolveZone(q.zone)
  const dayStartHour = clampDayStartHour(q.dayStartHour ?? 0)
  const now = new Date()
  const today = studyDayKey(now, zone, dayStartHour)
  const from = q.from ?? addDaysToDayKey(today, -q.lookback)
  const keys = studyDayKeys(from, q.days)

  const open = listTaskItems({ projectId: 'any', parentId: 'any' })
  const byDay = new Map<string, TaskRow[]>()
  for (const task of open) {
    // Anchor on the due day; deadline-only tasks (no due) surface on their
    // deadline day so the timeline shows the hard date (S3-63 semantics).
    const day = anchorDay(task, zone, dayStartHour)
    if (day === null) continue
    const bucket = byDay.get(day) ?? []
    bucket.push(task)
    byDay.set(day, bucket)
  }

  // Cards due in the range, read wide by a day on each side and bucketed by the
  // learner's study day in core. A card 3 days overdue keeps its own day, so the
  // pile's age is visible instead of being folded into today.
  const first = keys[0]!
  const last = keys[keys.length - 1]!
  const rangeStart = `${addDaysToDayKey(first, -1)}T00:00:00.000Z`
  const rangeEnd = `${addDaysToDayKey(last, 2)}T00:00:00.000Z`
  let dueAt: string[] = []
  try {
    const rows = db
      .select({ due: cards.due })
      .from(cards)
      .where(
        and(
          eq(cards.suspended, false),
          inCurriculumWorkspace(cards.workspaceId, scope.workspaceId),
          gte(cards.due, rangeStart),
          lte(cards.due, rangeEnd),
        ),
      )
      .all()
    dueAt = rows.map((r) => r.due)
  } catch {
    // A collection without the cards table yet has no reviews to show; the
    // timeline still renders its tasks.
    dueAt = []
  }

  const calendar = buildStudyCalendar({
    now,
    zone,
    dayStartHour,
    days: q.days,
    from,
    tasks: open,
    dueAt,
  })
  const calendarDay = new Map(calendar.days.map((d) => [d.day, d]))

  // Where the sessions that never happened could go next. The learner's study
  // hours are the budget; a plan is a proposal and this read writes nothing.
  // One settings row per install: `user_settings.id` defaults to 'default' and the row carries no
  // workspace column, so the study hours and review ceiling here are the install's, not a
  // workspace's. That is the row the settings screens write, so reading it unscoped is correct.
  const settings = db.select().from(userSettings).limit(1).all()[0]
  const capacity = {
    hours: settings?.studyHours ?? DEFAULT_STUDY_CAPACITY.hours,
    reviewCeiling: settings?.reviewCeiling ?? DEFAULT_STUDY_CAPACITY.reviewCeiling,
  }
  // PLN-135 rule 1: minutes older than 14 days are history, not work, so they are
  // not part of the plan. Reviews are never in `days[].sessions`, so catch-up
  // cannot move a review card (rule 5).
  //
  // The plan gets its own calendar, because the display window is the caller's
  // choice: with `lookback` 0 the days before today are not in `calendar` at all,
  // and a plan built from that window sees nothing missed. This one runs from the
  // 14 day floor to the end of the search, whatever the caller asked to see.
  const backlogFloor = addDaysToDayKey(calendar.today, -BACKLOG_HORIZON_DAYS)
  const planDays = diffDayKeys(backlogFloor, calendar.today) + 1 + BACKLOG_HORIZON_DAYS
  const planCalendar = buildStudyCalendar({
    now,
    zone,
    dayStartHour,
    days: planDays,
    from: backlogFloor,
    tasks: open,
    dueAt,
  })
  const missedSessions = planCalendar.days.flatMap((d) =>
    d.sessions.filter((session) => d.states[session.id] === 'missed'),
  )
  const backlogPlan = planBacklog({
    missed: missedSessions,
    sessions: planCalendar.days.flatMap((d) => d.sessions),
    capacity,
    today: calendar.today,
    nowMinute: calendar.nowMinute,
    zone,
    dayStartHour,
  })

  return Response.json({
    today: calendar.today,
    zone: calendar.zone,
    dayStartHour: calendar.dayStartHour,
    nowMinute: calendar.nowMinute,
    totals: calendar.totals,
    days: keys.map((day) => {
      const cal = calendarDay.get(day)!
      return {
        day,
        trackedMs: sumTimeLogs({ from: day, to: day }),
        blocks: (byDay.get(day) ?? []).map((t) => ({
          id: t.id,
          title: t.title,
          // The block size input: estimate, falling back to tracked-so-far.
          estimateMs: t.estimateMs,
          trackedMs: Object.values(t.timeSpentOnDay).reduce((a, b) => a + b, 0),
          priority: t.priority,
          deadline: t.deadline,
          deadlinePassed: t.deadline !== null && t.deadline < day,
          due: t.due,
          dueWithTime: t.dueWithTime,
        })),
        dueCount: cal.dueCount,
        sessions: cal.sessions,
        overlaps: cal.overlaps,
        missedCount: cal.missedCount,
        states: cal.states,
        plannedMinutes: cal.plannedMinutes,
        past: cal.past,
      }
    }),
    backlog: {
      message: backlogPlan.message,
      hitHorizon: backlogPlan.hitHorizon,
      moves: backlogPlan.moves.map((m) => ({
        taskId: m.session.taskId,
        title: m.session.title,
        toDay: m.toDay,
        due: m.due,
        timeMinute: m.timeMinute,
      })),
      leftOver: backlogPlan.leftOver.map((s) => ({ taskId: s.taskId, title: s.title })),
    },
    overdue: open.flatMap((t) => {
      const day = anchorDay(t, zone, dayStartHour)
      if (day === null || day >= today) return []
      return [
        {
          id: t.id,
          title: t.title,
          due: t.due,
          estimateMs: t.estimateMs,
          day,
          daysLate: daysLate(day, today),
        },
      ]
    }),
  })
})
