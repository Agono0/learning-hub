/**
 * GET /api/dashboard — the payload the Today page (app/page.tsx) renders:
 * due-card count, streak, XP totals, daily quote and quest, the
 * "fresh start" flag, and the Zeigarnik open loops (unfinished lessons and
 * upcoming exams — Zeigarnik 1927: interrupted tasks stay in memory, so
 * surfacing them invites completion). Extracted verbatim from the former
 * server component's getDashboard() so the page can become a client
 * component that fetches this.
 */
import { and, asc, eq, gte, sql } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { userSettings } from '@learning-hub/db/schema/10-ai-canvas-chat'
import { inReadScope } from '@learning-hub/db/repos/content-scope'
import { getAgendaSkippedKinds } from '@learning-hub/db/repos/agenda-skips'
import { getOpenFocusSessionFor } from '@learning-hub/db/repos/focus-lock'
import { getDailyQuest } from '@learning-hub/db/repos/quests'
import { getDailyQuote } from '@learning-hub/db/repos/quotes'
import {
  getDueCardCount,
  getStreakRow,
  getTodayReviewTallies,
  getXpTotals,
} from '@learning-hub/db/repos/stats'
import {
  courses,
  examDates,
  lessonProgress,
  lessons,
  units,
} from '@learning-hub/db/schema/04-curriculum'
import { journalEntries, quotes } from '@learning-hub/db/schema/05-human-systems'
import { quests, streaks } from '@learning-hub/db/schema/06-motivation-events'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import {
  buildAgenda,
  examDaysLeft,
  AGENDA_HREFS,
  FOCUS_TARGET_MINUTES,
  lessonHref,
  questAgendaLabel,
  type AgendaItem,
} from '@learning-hub/core/agenda'
import { buildNotifications, type NotificationItem } from '@learning-hub/core/notifications'
import { dayKey, isWeekend } from '@learning-hub/core/streaks'
import { guardSection } from '@learning-hub/core/agenda'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { seatActor, seatLearner } from '@/server/seat-scope'
import { worldUserId } from '@/server/handlers/world/owner'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** One unfinished thing the dashboard invites the learner back to. */
export interface OpenLoop {
  kind: 'lesson' | 'exam'
  /** direct link target (query params included; static-export safe) */
  href: string
  title: string
  /** lessons: the course title. exams: empty, the day is in `examDate`. */
  context: string
  /** lessons: when it was started; exams: ISO date of the exam */
  at: string
  /**
   * exams only: the exam's calendar day (`YYYY-MM-DD`). A day is not an instant and not a
   * sentence, so the surface formats it in the reader's language and digits
   * (`formatCalendarDay`) instead of the handler printing the stored string (#3188).
   */
  examDate?: string
  /**
   * lessons only: seconds recorded against this lesson's progress row
   * (`lesson_progress.time_spent_sec`), the one place the app already stores how long a learner
   * has spent on a lesson. Raw seconds, not a sentence, for the same reason as `examDate`: the
   * surface writes the minutes in the reader's language and digits (#3912). A lesson with no
   * recorded time is 0 and the card falls back to its older line.
   */
  timeSpentSec?: number
}

/** The exact shape app/page.tsx consumed. */
export interface DashboardData {
  dueCount: number
  streak:
    | typeof streaks.$inferSelect
    | {
        current: number
        best: number
        freezes: number
        weekendAmulet: boolean
        lastActiveDate: null
      }
  xpTotal: number
  xpToday: number
  quote: typeof quotes.$inferSelect | null
  quest: typeof quests.$inferSelect | null
  freshStart: boolean
  dateKey: string
  openLoops: OpenLoop[]
  /** prioritized "do this next" list (packages/core/src/agenda.ts) */
  agenda: AgendaItem[]
  /** needs-attention list for the bell (packages/core/src/notifications.ts) */
  notifications: NotificationItem[]
  /** focus minutes actually completed today (UTC day bucket) — the Daily Loop focus ring */
  focusMinutesToday: number
  /** reviews committed today (revlog rows, undone excluded) — the Daily Loop reviews ring */
  reviewsToday: number
  /** the learner's daily review target (setting, default 20); the Review loop ring fills to it */
  reviewTarget: number
  /**
   * The focus session currently running (not completed AND not ended), if any —
   * same "live" definition as GET /api/focus. Null when nothing is running.
   */
  runningFocus: {
    id: number
    startedAt: string
    plannedMinutes: number
  } | null
  /**
   * Names of sections that failed to load (AGD-113). Absent when everything
   * loaded. The agenda leaves out rows whose facts could not be read, so a
   * missing row never claims the work is done.
   */
  degraded?: string[]
}

function isFreshStartMoment(d: Date): boolean {
  return d.getUTCDay() === 1 || d.getUTCDate() === 1
}

/** GET /api/dashboard */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const now = new Date()
  const today = dayKey(now)
  // Journal rows are keyed by the learner's LOCAL day (the page writes `date` from its own
  // clock), so the "journaled today" fact must use the same day. Between local midnight and
  // the UTC midnight the two keys disagree, and a UTC check would tell a learner who just
  // wrote their entry to go and log a small win (JRA-202). Everything else on this payload
  // stays on the UTC key it has always used.
  const journalToday = dayKey(now, tzOffsetFromQuery(req))
  // The caller's workspace (#7089): the dashboard's counters are counts of rows somebody owns, and
  // every one of them was counting the whole install.
  const scope = writeScope(principal)
  // Each section is read on its own (AGD-113): one failure is named in
  // `degraded` and its rows are left out, instead of failing the whole page.
  const failed: string[] = []

  // Shared stats repo: the same aggregations MCP/CLI/the headless server serve.
  // The number on this page is the reader's own (#6794): a card they have never graded is due for
  // them even when the install scheduled it months out.
  const dueCount = await guardSection(
    'reviews',
    () => getDueCardCount({ now, scope, seat: seatActor(principal) }),
    0,
    failed,
  )
  const streakRow = await guardSection(
    'streak',
    () => getStreakRow({ now, seat: seatLearner(principal).learnerId }),
    null,
    failed,
  )
  const { total: xpTotal, today: xpToday } = await guardSection(
    'xp',
    () => getXpTotals({ now }),
    { total: 0, today: 0 },
    failed,
  )
  const quote = await guardSection(
    'quote',
    () => getDailyQuote({ date: today }).quote ?? null,
    null,
    failed,
  )
  const todayQuest = await guardSection('quest', () => getDailyQuest(today) ?? null, null, failed)

  // Rows the learner skipped for today (AGD-114). Device-local.
  const skippedKinds = await guardSection(
    'skips',
    () => getAgendaSkippedKinds(today),
    [] as string[],
    failed,
  )

  // Zeigarnik open loops: unfinished lessons (most recently started first)
  // and upcoming exams, surfaced so the learner can close the loop.
  const inProgress = await guardSection(
    'lessons',
    () =>
      db
        .select({
          lessonId: lessons.id,
          lessonTitle: lessons.title,
          courseTitle: courses.title,
          courseId: courses.id,
          startedAt: lessonProgress.startedAt,
          // The same row already carries the elapsed time; selecting it is what makes the
          // continue card able to say how far in the lesson is (#3912).
          timeSpentSec: lessonProgress.timeSpentSec,
        })
        .from(lessonProgress)
        .innerJoin(lessons, eq(lessonProgress.lessonId, lessons.id))
        .innerJoin(units, eq(lessons.unitId, units.id))
        .innerJoin(courses, eq(units.courseId, courses.id))
        .where(
          and(
            eq(lessonProgress.status, 'in_progress'),
            // Whose continue card this is (#7089). The row names both the workspace it was written
            // in and the learner it belongs to, and neither was asked: a card that says "continue"
            // over another learner's progress is the wrong sentence on the screen, not only a wider
            // read. `user_id` is the actor the lesson was started as (`startLesson` writes
            // `principal.actorId`), and a row written before attribution carries null and is never
            // a learner's own.
            eq(lessonProgress.userId, principal.actorId),
            inReadScope(lessonProgress.workspaceId, scope.workspaceId),
          ),
        )
        .orderBy(sql`${lessonProgress.startedAt} desc`)
        .limit(3),
    [],
    failed,
  )

  const upcomingExams = await guardSection(
    'exams',
    () =>
      db
        .select({
          id: examDates.id,
          title: examDates.title,
          date: examDates.date,
          courseId: examDates.courseId,
        })
        .from(examDates)
        // The same read rule as every other content list (#7089): the install's own dates carry a
        // null workspace and belong to every workspace on it, and another named workspace's dates
        // are that workspace's own. The bell on this page counted every workspace's exams.
        .where(
          and(gte(examDates.date, today), inReadScope(examDates.workspaceId, scope.workspaceId)),
        )
        .orderBy(asc(examDates.date))
        // More than the bell shows: the bell applies its own horizon (NTI-123), so a far
        // exam must not take the second slot from a nearer one that was never fetched.
        .limit(5),
    [],
    failed,
  )

  const openLoops: OpenLoop[] = [
    ...inProgress.map((l): OpenLoop => ({
      kind: 'lesson',
      href: lessonHref(l.lessonId),
      title: l.lessonTitle,
      context: l.courseTitle,
      at: l.startedAt,
      timeSpentSec: l.timeSpentSec,
    })),
    ...upcomingExams.slice(0, 2).map((e): OpenLoop => ({
      kind: 'exam',
      href: e.courseId != null ? `/courses/exam?id=${e.courseId}` : AGENDA_HREFS.exam,
      title: e.title,
      context: '',
      at: e.date,
      examDate: e.date,
    })),
  ]

  // Today agenda facts beyond the loops above: focus minutes and the journal.
  const focusMinutesRead = await guardSection(
    'focus',
    async () => {
      const [focusRow] = await db
        .select({ minutes: sql<number>`coalesce(sum(${focusSessions.actualMinutes}), 0)` })
        .from(focusSessions)
        .where(
          and(
            gte(focusSessions.startedAt, `${today}T00:00:00.000Z`),
            eq(focusSessions.completed, true),
          ),
        )
      return Math.round(Number(focusRow?.minutes ?? 0))
    },
    null,
    failed,
  )
  const focusMinutesToday = focusMinutesRead ?? 0

  // Reviews committed today: the shared stats repo (undone reviews excluded,
  // ADR 0004) over the same UTC day key the agenda and XP totals use.
  const reviewsToday = await guardSection(
    'reviewsToday',
    () => getTodayReviewTallies({ now, scope }).reviews,
    0,
    failed,
  )

  const reviewTarget = await guardSection(
    'reviewTarget',
    async () => {
      const [targetRow] = await db
        .select({ reviewTarget: userSettings.reviewTarget })
        .from(userSettings)
        .limit(1)
      return targetRow?.reviewTarget && targetRow.reviewTarget > 0 ? targetRow.reviewTarget : 20
    },
    20,
    failed,
  )

  // The live focus session (not completed, not ended) of this caller (#8236). The repo call took no
  // actor, so the ring showed whichever block was newest in the install - the same leak the focus
  // list had. The predicate is the one `focus/[id]` states: a block belongs to the actor who
  // started it.
  const runningFocus = await guardSection(
    'runningFocus',
    () => {
      const openFocus = getOpenFocusSessionFor(principal.actorId)
      return openFocus
        ? {
            id: openFocus.id,
            startedAt: openFocus.startedAt,
            plannedMinutes: openFocus.plannedMinutes,
          }
        : null
    },
    null,
    failed,
  )

  const journalDone = await guardSection(
    'journal',
    async () => {
      const [journalRow] = await db
        .select({ id: journalEntries.id })
        .from(journalEntries)
        .where(
          and(
            eq(journalEntries.date, journalToday),
            eq(journalEntries.userId, worldUserId(principal)),
          ),
        )
        .limit(1)
      return journalRow != null
    },
    null,
    failed,
  )

  // A section that could not be read never produces a row that claims work is
  // pending: focus, journal and quest rows are left out when their facts failed.
  const agenda: AgendaItem[] = buildAgenda({
    dueCount,
    exams: upcomingExams.map((e) => ({
      // The row id travels with the fact: the core builds `exam:<id>` from it, so two exams
      // that share a title keep distinct, rename-stable ids and the href links the exact exam
      // (NTI-141). Dropping it here is what made ids fall back to the title.
      id: e.id,
      title: e.title,
      daysLeft: examDaysLeft(e.date, today),
      courseId: e.courseId,
    })),
    inProgressLessons: inProgress.map((l) => ({
      lessonId: l.lessonId,
      title: l.lessonTitle,
      courseTitle: l.courseTitle,
    })),
    focusMinutesToday: focusMinutesRead === null ? FOCUS_TARGET_MINUTES : focusMinutesToday,
    focusTargetMinutes: FOCUS_TARGET_MINUTES,
    quest: todayQuest
      ? { title: questAgendaLabel(todayQuest.items), completed: todayQuest.completed }
      : null,
    journalDoneToday: journalDone === null ? true : journalDone,
    skippedKinds,
  })

  const streakState = {
    current: streakRow?.current ?? 0,
    lastActiveDate: streakRow?.lastActiveDate ?? null,
    // The protections that can still save a missed day (NTI-125).
    freezes: streakRow?.freezes ?? 0,
    weekendAmulet: streakRow?.weekendAmulet ?? false,
  }
  const notifications: NotificationItem[] = buildNotifications({
    dueCount,
    exams: upcomingExams.map((e) => ({
      // The row id travels with the fact: the core builds `exam:<id>` from it, so two exams
      // that share a title keep distinct, rename-stable ids and the href links the exact exam
      // (NTI-141). Dropping it here is what made ids fall back to the title.
      id: e.id,
      title: e.title,
      daysLeft: examDaysLeft(e.date, today),
      courseId: e.courseId,
    })),
    streak: streakState,
    today,
    // The streak buckets by the local day; the amulet only covers a weekend day, so the
    // weekend question has to be asked in the same bucket.
    isWeekendDay: isWeekend(now, tzOffsetFromQuery(req)),
    openLessons: inProgress.map((l) => ({
      lessonId: l.lessonId,
      title: l.lessonTitle,
      startedAt: l.startedAt,
    })),
  })

  const payload: DashboardData = {
    dueCount,
    streak: streakRow ?? {
      current: 0,
      best: 0,
      freezes: 2,
      weekendAmulet: false,
      lastActiveDate: null,
    },
    xpTotal: Number(xpTotal),
    xpToday: Number(xpToday),
    quote: quote ?? null,
    quest: todayQuest ?? null,
    freshStart: isFreshStartMoment(now),
    dateKey: today,
    openLoops,
    agenda,
    notifications,
    focusMinutesToday,
    reviewsToday,
    reviewTarget,
    runningFocus,
    ...(failed.length > 0 ? { degraded: failed } : {}),
  }
  return Response.json(payload)
})
