'use client'

import React from 'react'

/**
 * Study planner (M4), direction B: one clock, one action.
 *
 * The page used to list the day three times - a next-block panel with a Start, a day list, and a card
 * with its own list and a Start on every row - and then put twenty panels behind one disclosure. It
 * measured 76 controls, 4 panels and 3 of them past the fold at 390px.
 *
 * This is the rewrite the measurement chose: the day is drawn once, as a 06:00-23:00 clock with the
 * calendar's busy time behind it and a line for now; the panel header carries the one action the day
 * asks for (start the block that is due, or go plan the week); the per-block actions live behind one
 * line, "Start times and actions"; the week is a strip with the template behind its own line; and
 * every other planning surface is one tab away instead of fourteen panels down.
 *
 * Nothing was removed to make the top calm. Every card the old page carried is still mounted, in the
 * tab that owns it, and every action that writes still writes: start -> /focus?block=, early finish
 * and move -> POST /api/planner/reschedule, remove -> DELETE /api/planner/blocks/:id, the close-out
 * question -> POST /api/study-days.
 */
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, ChevronDown } from 'lucide-react'
import { busyForDay, resolveConflicts } from '@learning-hub/core/planner/conflicts'
import { conflictMarks } from '@/lib/planner-day-blocks'
import { apiGet, apiSend } from '@/lib/transport'
import { formatAppNumber } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import { PageHeader, Skeleton } from '@/ui'
// `Tabs` and `TabItem` left the barrel in #6682 / #7518 (they reach @/motion); the kit's own module is
// the import path.
import { Tabs, type TabItem } from '@/ui/Tabs'
import { LoadFailure } from '@/ui/LoadFailure'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStudyDays } from '@/components/planner/use-study-days'
import { readResultOf } from '@/lib/read-state'
import { tabPanelProps } from '@/lib/control-a11y'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { useStoredSetting } from '@/lib/settings-store'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  StudyPlannerMatrix,
  type PlannerCourse,
  type WeeklyPlanShape,
} from '@/components/StudyPlannerMatrix'
import { type DailyTarget } from '@learning-hub/core/planner/daily-target'
import { DailyTargetCard } from '@/components/planner/DailyTargetCard'
import { EnergyCurveCard } from '@/components/planner/EnergyCurveCard'
import { ReminderReconcileCard } from '@/components/planner/ReminderReconcileCard'
import { CloseDaySheet } from '@/components/planner/CloseDaySheet'
import { CloseOutCard } from '@/components/planner/CloseOutCard'
import { NightGuardSheet } from '@/components/planner/NightGuardSheet'
import { ConflictBanner, ExamWindowBanner } from '@/components/planner/DayBanners'
import { ExamWindowCard } from '@/components/planner/ExamWindowCard'
import { usePlannerWindows } from '@/lib/use-planner-windows'
import { examCourseIds, windowItems as windowItemsForDay } from '@/lib/planner-windows'
import { CatchUpCard } from '@/components/planner/CatchUpCard'
import { WorkloadCard } from '@/components/planner/WorkloadCard'
import { DeadlinesCard } from '@/components/planner/DeadlinesCard'
import { WeekSuggestionsCard } from '@/components/planner/WeekSuggestionsCard'
import { PlanExportCard } from '@/components/planner/PlanExportCard'
import { PlanImportCard } from '@/components/planner/PlanImportCard'
import { MonthCard } from '@/components/planner/MonthCard'
import { RebalanceCard } from '@/components/planner/RebalanceCard'
import { PlanHistoryCard } from '@/components/planner/PlanHistoryCard'
import { ExamPaceLines, type CoursePaceView } from '@/components/planner/ExamPaceLines'
import { PlannerDayClock, type ClockBand } from '@/components/planner/PlannerDayClock'
import { PlannerDayActions } from '@/components/planner/PlannerDayActions'
import { PlannerPrimaryAction } from '@/components/planner/PlannerPrimaryAction'
import { dayMeasures, primaryAction } from '@/components/planner/planner-day-clock'
import { CalendarSubscriptions } from '@/components/CalendarSubscriptions'
import { CalendarFeedPanel } from '@/components/calendar-feed/CalendarFeedPanel'
import { TaskPlannerBoard } from '@/components/tasks/TaskPlannerBoard'
import { writeClipboardText } from '@/lib/clipboard'
import { reportWriteFailure } from '@/lib/write-failure'
import { useOptionalGlobalTimer } from '@/lib/use-global-timer'
import { focusBlockRunning } from '@/lib/focus-session-running'
import { idleTimerState } from '@learning-hub/core/focus-timer'
import { MotionSurface } from '@/motion'
import './planner-lane-catalogs'
import { useConfirm } from '@/components/ui/use-confirm'

interface PlannerData {
  savedPlan: WeeklyPlanShape | null
  courses: PlannerCourse[]
  paces?: CoursePaceView[]
  todayTarget?: DailyTarget
  savedWeeklyMinutes: number
  savedRestDay: number | null
  exams?: { id: number; title: string; date: string }[]
}

/** Today's planned blocks, as the day queries answer them. */
interface DayBlockRow {
  id: number
  date: string
  startMinute?: number
  endMinute?: number
  minutes: number
  label?: string | null
  courseId?: number | null
  status?: string | null
  actualSeconds?: number | null
  partialSeconds?: number | null
}

interface BusyPeriod {
  calendarId: string
  startMinute: number
  endMinute: number
  title: string | null
  allDay: boolean
  date: string
}

const TABS = ['plan', 'load', 'exams', 'review', 'calendars'] as const
type PlannerTab = (typeof TABS)[number]

export default function PlannerPage() {
  const { ask, confirmDialog } = useConfirm()
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const { t, locale: resolvedLocale } = useAppTranslator(locale)
  // A running focus session is not interrupted by the night guard, and the session runs on the one
  // global timer, not on this page. Read, not required: no provider means no session running.
  const timer = useOptionalGlobalTimer()
  const timerState = timer?.state ?? idleTimerState()
  const todayKey = useMemo(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate(),
    ).padStart(2, '0')}`
  }, [])
  const nowMinute = useMemo(() => {
    const now = new Date()
    return now.getHours() * 60 + now.getMinutes()
  }, [])
  const [tab, setTab] = useState<PlannerTab>('plan')

  const {
    data: todayBlocks,
    isError: blocksFailed,
    error: blocksError,
    refetch: refetchBlocks,
  } = useQuery<{ blocks: DayBlockRow[] }>({
    queryKey: ['planner-blocks', todayKey],
    queryFn: () =>
      apiGet<{ blocks: DayBlockRow[] }>('/api/planner/blocks', { from: todayKey, to: todayKey }),
  })

  // Busy time the app actually has: the learner's own academic calendar, read-only (AMB-505).
  const { data: busy, isError: busyFailed } = useQuery<{ periods: BusyPeriod[] }>({
    queryKey: ['planner-busy', todayKey],
    queryFn: () =>
      apiGet<{ periods: BusyPeriod[] }>('/api/planner/busy', { from: todayKey, to: todayKey }),
  })
  const busyEvents = useMemo(
    () =>
      (busy?.periods ?? []).map((period, index) => ({
        id: `${period.calendarId}-${period.date}-${index}`,
        calendarId: period.calendarId,
        startMinute: period.startMinute,
        endMinute: period.endMinute,
        date: period.date,
        title: period.title,
        allDay: period.allDay,
      })),
    [busy],
  )
  const busyCalendars = useMemo(
    () => [...new Set((busy?.periods ?? []).map((period) => period.calendarId))],
    [busy],
  )

  const { data, isPending, isError, error, refetch } = useQuery<PlannerData>({
    queryKey: ['study-plan'],
    queryFn: () => apiGet<PlannerData>('/api/study-plan', { tz: new Date().getTimezoneOffset() }),
  })

  // The ledger seven cards below share (CloseOutCard, CatchUpCard, WorkloadCard, WeekSuggestionsCard,
  // PlannerDayActions, MonthCard, RebalanceCard). None of them can say it failed: without it they
  // draw nothing or leave their own reads disabled, so the page says it once, here (#8001).
  const { ledger } = useStudyDays()
  const ledgerState = readResultOf(ledger)

  // Exam windows: the learner's own list, and today's blocks read against it (AMB-506).
  const [windows, setWindows] = usePlannerWindows()
  const examCourses = useMemo(
    () => examCourseIds(windows, todayKey, data?.paces ?? []),
    [windows, todayKey, data?.paces],
  )
  const windowItemsToday = useMemo(
    () => windowItemsForDay(todayBlocks?.blocks ?? [], examCourses),
    [todayBlocks, examCourses],
  )

  const courseTitles = useMemo(
    () => new Map((data?.courses ?? []).map((course) => [course.courseId, course.title])),
    [data],
  )
  const dayListBlocks = useMemo(
    () =>
      (todayBlocks?.blocks ?? [])
        .filter((block) => typeof block.startMinute === 'number')
        .map((block) => ({
          id: String(block.id),
          startMinute: block.startMinute as number,
          endMinute:
            typeof block.endMinute === 'number'
              ? block.endMinute
              : (block.startMinute as number) + block.minutes,
          label:
            block.label ?? (block.courseId ? (courseTitles.get(block.courseId) ?? null) : null),
        })),
    [todayBlocks, courseTitles],
  )
  // The day's blocks as the conflict rules want them: what the calendar moved, and what it could not
  // place. One computation, read by the clock's tones and by the list's marks.
  const clockMarks = useMemo(() => {
    if (busyFailed) return {}
    const busyTime = busyForDay(busyEvents, todayKey, busyCalendars)
    const resolved = resolveConflicts(dayListBlocks, busyTime, {
      dayStartMinute: 0,
      dayEndMinute: 24 * 60,
    })
    return conflictMarks(resolved.moved, resolved.unresolved)
  }, [busyFailed, busyEvents, busyCalendars, dayListBlocks, todayKey])

  const clockBands: ClockBand[] = useMemo(
    () =>
      dayListBlocks.map((block) => {
        const row = (todayBlocks?.blocks ?? []).find((item) => String(item.id) === block.id)
        const mark = clockMarks[block.id]
        const tone: ClockBand['tone'] =
          row?.status === 'done'
            ? 'done'
            : row?.status === 'in-progress'
              ? 'running'
              : mark?.kind === 'unresolved'
                ? 'unplaced'
                : mark?.kind === 'moved'
                  ? 'moved'
                  : 'planned'
        return {
          id: block.id,
          startMinute: block.startMinute,
          endMinute: block.endMinute,
          label: block.label?.trim() ? block.label : t('pln.page.block'),
          tone,
        }
      }),
    [dayListBlocks, todayBlocks, clockMarks, t],
  )

  const measures = useMemo(
    () =>
      dayMeasures(
        (todayBlocks?.blocks ?? []).map((block) => ({
          id: block.id,
          startMinute: block.startMinute ?? 0,
          endMinute: block.endMinute ?? (block.startMinute ?? 0) + block.minutes,
          minutes: block.minutes,
          status: block.status ?? null,
          actualSeconds: block.actualSeconds ?? null,
        })),
      ),
    [todayBlocks],
  )
  const action = useMemo(
    () => primaryAction({ blocks: clockBands, nowMinute }),
    [clockBands, nowMinute],
  )

  // The week, as the template's seven days and one total.
  const weekMinutes = useMemo(
    () =>
      Array.from({ length: 7 }, (_, day) => Number(data?.savedPlan?.blocks?.[day]?.minutes ?? 0)),
    [data],
  )
  const weekTotal = useMemo(
    () => (data?.savedPlan?.blocks ?? []).reduce((total, block) => total + block.minutes, 0),
    [data],
  )
  const weekdayInitials = useMemo(() => {
    const format = new Intl.DateTimeFormat(resolvedLocale, { weekday: 'narrow' })
    // 2026-03-01 is a Sunday, so the strip reads Sunday first like the plan does.
    return Array.from({ length: 7 }, (_, day) => format.format(new Date(2026, 2, 1 + day)))
  }, [resolvedLocale])

  // Reminder engagement (F-08): notification clicks against sends, trailing week. It is a number
  // about the reminders the plan sends, so it lives with the review surfaces, not on the clock.
  const engagement = useQuery<{
    ok: boolean
    engagement?: { sent: number; clicked: number; engagementPct: number }
  }>({
    queryKey: ['reminder-engagement'],
    queryFn: () => apiGet('/api/reminders/log?limit=1'),
  })

  const [weeklyMinutes, setWeeklyMinutes] = useState(180)
  const [restDay, setRestDay] = useState<number | ''>('')
  const [touched, setTouched] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const savedPlan = data?.savedPlan ?? null

  useEffect(() => {
    if (data && !touched) {
      setWeeklyMinutes(data.savedWeeklyMinutes ?? 180)
      setRestDay(data.savedRestDay ?? '')
    }
  }, [data, touched])

  const buildMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.studyPlan'),
    mutationFn: () =>
      apiSend<{ ok: boolean; plan: WeeklyPlanShape }>('/api/study-plan', 'POST', {
        weeklyMinutes,
        restDay: restDay === '' ? null : restDay,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['study-plan'] }),
  })

  const removeMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.studyPlan'),
    mutationFn: () => apiSend('/api/study-plan', 'DELETE'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['study-plan'] }),
  })

  // One planned block out of today's list (spec 08.05): the row carries the button, the route removes
  // that block and nothing else, and the day is refetched so the counts and the marks are re-read.
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null)
  const deleteBlockMutation = useMutation({
    onError: (err) => {
      setDeletingBlockId(null)
      reportWriteFailure(err, 'failure.what.plannedBlock')
    },
    mutationFn: (id: number) => apiSend(`/api/planner/blocks/${id}`, 'DELETE'),
    onSuccess: () => {
      setDeletingBlockId(null)
      void qc.invalidateQueries({ queryKey: ['planner-blocks', todayKey] })
    },
  })

  const tonightBlock = useMemo(() => {
    const open = (todayBlocks?.blocks ?? [])
      .filter(
        (block) =>
          block.status !== 'done' &&
          (block.actualSeconds ?? 0) === 0 &&
          (block.partialSeconds ?? 0) === 0,
      )
      .sort((a, b) => (a.startMinute ?? 0) - (b.startMinute ?? 0))[0]
    return open ? { id: String(open.id), minutes: open.minutes } : null
  }, [todayBlocks])
  const moveBlockMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.plannedBlock'),
    mutationFn: (args: { id: string; date: string }) =>
      apiSend<{ ok: boolean; block: { startMinute: number } }>(
        `/api/planner/blocks/${args.id}`,
        'PATCH',
        { date: args.date },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['planner-blocks'] })
    },
  })

  const derivedExams = (data?.courses ?? [])
    .filter((c): c is PlannerCourse & { examDate: string } => !!c.examDate)
    .map((c) => ({
      id: c.courseId,
      title: `${c.title} Exam`,
      date: c.examDate,
    }))

  const examsForHeader = data?.exams && data.exams.length > 0 ? data.exams : derivedExams
  const nextExam = examsForHeader
    .filter((exam) => new Date(exam.date).getTime() >= Date.now())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0]
  const daysToExam = nextExam
    ? Math.max(0, Math.ceil((new Date(nextExam.date).getTime() - Date.now()) / 86_400_000))
    : 0
  const examRows = examsForHeader
    .filter((exam) => new Date(exam.date).getTime() >= Date.now())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3)
    .map((exam) => ({
      id: exam.id,
      title: exam.title,
      days: Math.max(0, Math.ceil((new Date(exam.date).getTime() - Date.now()) / 86_400_000)),
    }))

  const matrixRevealRef = useGsapReveal<HTMLDivElement>()

  const tabItems: TabItem<PlannerTab>[] = [
    { key: 'plan', label: t('pln.page.tab.plan') },
    { key: 'load', label: t('pln.page.tab.load') },
    { key: 'exams', label: t('pln.page.tab.exams') },
    { key: 'review', label: t('pln.page.tab.review') },
    { key: 'calendars', label: t('pln.page.tab.calendars') },
  ]

  // The day's read is still in flight: a skeleton, not the finished frame. Everything below draws
  // from `data?.` defaults, so the unfixed frame showed a 06:00-23:00 clock with no blocks, a header
  // counting 0 and a "plan the week" action - a plausible "your day is clear" for a learner whose day
  // may already be planned. The ledger beside it already knows how to say a read failed; this says
  // one is running (#8106).
  if (isPending) {
    return (
      <div className="w-full space-y-4" data-planner-pending="">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <MotionSurface id="planner.page">
        <PageHeader
          icon={<CalendarPlus className="h-6 w-6 text-indigo-400" />}
          title={t('pln.page.title')}
          subtitle={
            nextExam
              ? t('pln.page.subtitleExam', {
                  title: nextExam.title,
                  days: daysToExam,
                  count: dayListBlocks.length,
                })
              : t('pln.page.subtitle', { count: dayListBlocks.length })
          }
        />
      </MotionSurface>

      {isError && (
        <LoadFailure
          error={error}
          what={t('planner.failure.what')}
          onRetry={() => void refetch()}
        />
      )}

      {ledgerState.status === 'failed' && (
        <LocalizedLoadFailure
          error={ledgerState.error}
          what={t('planner.failure.what')}
          onRetry={() => void ledger.refetch()}
        />
      )}

      {/* The day, once: one clock, one action, and the block-level actions behind one line. On a
          desktop the week sits beside it - the two things a learner opens this page for - instead of
          one full-width column of cards. */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <MotionSurface
          id="planner.page"
          as="section"
          className="panel space-y-3"
          delayS={staggerDelay(1)}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-strong">{t('pln.page.today')}</h2>
            <PlannerPrimaryAction action={action} />
          </div>

          {/* A finished study day that is still waiting for its close-out is the one thing on this page
            with a write due, and it appears exactly when that write can land. */}
          <CloseOutCard />

          <ConflictBanner
            blocks={dayListBlocks}
            events={busyEvents}
            visibleCalendars={busyCalendars}
            today={todayKey}
            calendarFailed={busyFailed}
          />

          <PlannerDayClock bands={clockBands} busy={busy?.periods ?? []} nowMinute={nowMinute} />

          <div className="flex flex-wrap items-end gap-6">
            <Measure
              label={t('pln.page.planned')}
              value={formatAppNumber(measures.planned)}
              unit={t('pln.page.min')}
            />
            <Measure
              label={t('pln.page.done')}
              value={formatAppNumber(measures.done)}
              unit={t('pln.page.min')}
            />
            <Measure label={t('pln.page.left')} value={formatAppNumber(measures.left)} />
          </div>

          {blocksFailed ? (
            <LocalizedLoadFailure
              error={blocksError}
              what={t('failure.what.taskPlanner')}
              onRetry={() => void refetchBlocks()}
            />
          ) : (
            <details className="group rounded-lg border border-neutral-200 dark:border-(--hub-border)">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-medium text-strong">
                <span>{t('pln.page.actions')}</span>
                <span className="flex items-center gap-1 text-xs font-normal text-tertiary">
                  <span className="hidden sm:inline">{t('pln.page.actionsHint')}</span>
                  <ChevronDown
                    className="h-4 w-4 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </span>
              </summary>
              <div className="px-3 pb-3 pt-1">
                <PlannerDayActions
                  onDelete={(block) => {
                    void ask({
                      title: t('destructive.planner.block.title'),
                      confirmLabel: t('destructive.confirm.delete'),
                      cancelLabel: t('destructive.confirm.cancel'),
                      destructive: true,
                    }).then((ok) => {
                      if (!ok) return
                      setDeletingBlockId(String(block.id))
                      deleteBlockMutation.mutate(block.id)
                    })
                  }}
                />
              </div>
            </details>
          )}
        </MotionSurface>

        {/* The week: a strip you can read at a glance, and the template behind its own line. */}
        <MotionSurface id="planner.page" delayS={staggerDelay(2)}>
          <section className="panel space-y-3" id="planner-week">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
              <h2 className="text-sm font-semibold text-strong">{t('pln.page.week')}</h2>
              <p className="text-xs text-tertiary">
                {t('pln.page.weekTotal', { minutes: weekTotal })}
              </p>
            </div>

            <div
              className="flex items-end justify-between gap-1"
              aria-hidden="true"
              data-week-strip=""
            >
              {weekMinutes.map((minutes, index) => (
                <div key={index} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-indigo-500/70"
                    style={{
                      height: `${Math.round((minutes / Math.max(1, ...weekMinutes)) * 56) + 2}px`,
                    }}
                  />
                  <span className="text-[10px] text-tertiary">{weekdayInitials[index]}</span>
                </div>
              ))}
            </div>

            {examRows.length > 0 ? (
              <ul className="space-y-1 text-xs text-secondary" data-week-exams="">
                {examRows.map((exam) => (
                  <li key={exam.id} className="flex items-baseline justify-between gap-2">
                    <span className="truncate">{exam.title}</span>
                    <span className="shrink-0 tabular-nums text-tertiary">
                      {t('pln.page.examIn', { days: exam.days })}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            <details className="group rounded-lg border border-neutral-200 dark:border-(--hub-border)">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-medium text-strong">
                <span>{t('pln.page.buildWeek')}</span>
                <span className="flex items-center gap-1 text-xs font-normal text-tertiary">
                  <span className="hidden sm:inline">{t('pln.page.buildWeekHint')}</span>
                  <ChevronDown
                    className="h-4 w-4 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </span>
              </summary>
              <div className="px-3 pb-3 pt-1" ref={matrixRevealRef}>
                <StudyPlannerMatrix
                  plan={savedPlan}
                  courses={data?.courses ?? []}
                  exams={examsForHeader}
                  weeklyMinutes={weeklyMinutes}
                  restDay={restDay}
                  onUpdateWeeklyMinutes={(mins) => {
                    setTouched(true)
                    setWeeklyMinutes(mins)
                  }}
                  onUpdateRestDay={(day) => {
                    setTouched(true)
                    setRestDay(day)
                  }}
                  onRebuildPlan={() => buildMutation.mutate()}
                  onRemovePlan={() => setConfirmRemove(true)}
                  isRebuilding={buildMutation.isPending}
                />
              </div>
            </details>
          </section>
        </MotionSurface>
      </div>

      {/* Everything else, one tab away. Every card the page carried is mounted in the tab that owns
          it; none of them was dropped to make the top of the page calm. */}
      <section className="space-y-4" aria-label={t('pln.page.tabs.label')}>
        <Tabs
          items={tabItems}
          value={tab}
          onChange={setTab}
          label={t('pln.page.tabs.label')}
          idPrefix="planner"
        />
        <div {...tabPanelProps('planner', tab)} className="space-y-4">
          {tab === 'plan' ? (
            <>
              <WeekSuggestionsCard />
              <CatchUpCard
                blocks={data?.savedPlan?.blocks}
                weeklyMinutes={data?.savedWeeklyMinutes}
                restDay={data?.savedRestDay}
              />
              <DailyTargetCard target={data?.todayTarget} />
              <EnergyCurveCard />
              <ReminderReconcileCard />
            </>
          ) : null}
          {tab === 'load' ? (
            <>
              <WorkloadCard />
              <MonthCard />
              <RebalanceCard />
              <DeadlinesCard />
              <TaskPlannerBoard />
            </>
          ) : null}
          {tab === 'exams' ? (
            <>
              <ExamWindowBanner
                windows={windows}
                today={todayKey}
                dayMinutes={measures.planned}
                items={windowItemsToday}
              />
              <ExamWindowCard
                windows={windows}
                onChange={setWindows}
                paces={data?.paces ?? []}
                today={todayKey}
              />
              <ExamPaceLines paces={data?.paces ?? []} />
              <NightGuardSheet
                today={todayKey}
                nowMinute={nowMinute}
                sessionRunning={focusBlockRunning(timerState)}
                block={tonightBlock ?? undefined}
                onMovedToTomorrow={(block) =>
                  moveBlockMutation
                    .mutateAsync(block)
                    .then((res) => ({ startMinute: res.block.startMinute }))
                }
              />
            </>
          ) : null}
          {tab === 'review' ? (
            <>
              {engagement.data?.engagement && engagement.data.engagement.sent > 0 ? (
                <p className="text-xs text-tertiary">
                  {t('pln.page.engagement', {
                    clicked: engagement.data.engagement.clicked,
                    sent: engagement.data.engagement.sent,
                    pct: engagement.data.engagement.engagementPct,
                  })}
                </p>
              ) : null}
              <CloseDaySheet
                items={(todayBlocks?.blocks ?? []).map((block) => ({
                  id: String(block.id),
                  taskId: block.courseId ? String(block.courseId) : null,
                  date: block.date,
                  minutes: block.minutes,
                  state: 'pending' as const,
                  kind: block.label ?? undefined,
                }))}
              />
              <PlanHistoryCard />
              <PlanExportCard />
              <PlanImportCard />
            </>
          ) : null}
          {tab === 'calendars' ? (
            <>
              <CalendarSubscriptionCard />
              <CalendarSubscriptions />
              <CalendarFeedPanel />
            </>
          ) : null}
        </div>
      </section>

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('pln.page.removeTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('pln.page.removeBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('pln.page.keep')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={removeMutation.isPending}
              onClick={() => {
                setConfirmRemove(false)
                removeMutation.mutate()
              }}
            >
              {t('pln.page.remove')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {confirmDialog}
    </div>
  )
}

/** One measured number with its label: the row the clock panel keeps, and nothing more. */
function Measure({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-lg font-semibold tabular-nums text-strong">
        {value}
        {unit ? <span className="text-xs font-normal text-tertiary"> {unit}</span> : null}
      </span>
      <span className="text-xs text-tertiary">{label}</span>
    </div>
  )
}

/**
 * "Add to calendar" card for the live `/api/calendar.ics` feed. The handler was fully built (exams +
 * weekly plan blocks + review forecast) but had no UI entry point anywhere - this panel is that
 * entry point. `webcal://` is the scheme calendar apps register for; the https fallback covers
 * browsers.
 */
function CalendarSubscriptionCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const feedUrl = origin ? `${origin}/api/calendar.ics` : '/api/calendar.ics'
  const webcalUrl = feedUrl.replace(/^https?:/, 'webcal:')

  const copy = async () => {
    const ok = await writeClipboardText(feedUrl)
    if (!ok) {
      setCopyFailed(true)
      setTimeout(() => setCopyFailed(false), 3000)
      return
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="panel flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="text-sm font-semibold text-strong">{t('pln.page.calendarTitle')}</h3>
        <p className="text-xs text-tertiary dark:text-faint">{t('pln.page.calendarBody')}</p>
      </div>
      <div className="flex items-center gap-2">
        <a href={webcalUrl} className="btn min-h-[44px]" aria-label={t('pln.page.subscribeAria')}>
          {t('pln.page.subscribe')}
        </a>
        <button
          type="button"
          onClick={() => void copy()}
          className="btn-secondary min-h-[44px] border"
          aria-label={t('pln.page.copyAria')}
        >
          {copied ? t('pln.page.copied') : t('pln.page.copy')}
        </button>
        {copyFailed && (
          <span role="status" className="text-xs text-danger-text">
            {t('common.copy.failed')}
          </span>
        )}
      </div>
    </div>
  )
}
