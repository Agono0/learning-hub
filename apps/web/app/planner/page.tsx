'use client'

import React from 'react'

/**
 * Study planner (M4): minutes per week + rest day → an optimal weekly template built
 * from the REAL course workload (remaining hours, exam pressure). Exportable
 * as an .ics calendar file (all-day study blocks for the next 8 weeks).
 */
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { CalendarPlus, CalendarCheck, Check, ChevronDown, Copy, Play } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import { PageHeader } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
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
import { NightGuardSheet } from '@/components/planner/NightGuardSheet'
import { ConflictBanner, ExamWindowBanner } from '@/components/planner/DayBanners'
import { DayBlockList } from '@/components/planner/DayBlockList'
import { ExamWindowCard } from '@/components/planner/ExamWindowCard'
import { usePlannerWindows } from '@/lib/use-planner-windows'
import { examCourseIds, windowItems as windowItemsForDay } from '@/lib/planner-windows'
import { CloseOutCard } from '@/components/planner/CloseOutCard'
import { CatchUpCard } from '@/components/planner/CatchUpCard'
import { WorkloadCard } from '@/components/planner/WorkloadCard'
import { TodayBlocksCard } from '@/components/planner/TodayBlocksCard'
import { DeadlinesCard } from '@/components/planner/DeadlinesCard'
import { WeekSuggestionsCard } from '@/components/planner/WeekSuggestionsCard'
import { PlanExportCard } from '@/components/planner/PlanExportCard'
import { PlanImportCard } from '@/components/planner/PlanImportCard'
import { MonthCard } from '@/components/planner/MonthCard'
import { RebalanceCard } from '@/components/planner/RebalanceCard'
import { PlanHistoryCard } from '@/components/planner/PlanHistoryCard'
import { ExamPaceLines, type CoursePaceView } from '@/components/planner/ExamPaceLines'
import { CalendarSubscriptions } from '@/components/CalendarSubscriptions'
import { CalendarFeedPanel } from '@/components/calendar-feed/CalendarFeedPanel'
import { TaskPlannerBoard } from '@/components/tasks/TaskPlannerBoard'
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

export default function PlannerPage() {
  const { ask, confirmDialog } = useConfirm()
  const qc = useQueryClient()
  const { t } = useAppTranslator()
  // The night guard's rule 1 is "a running session is not interrupted", and the session runs on the
  // one global timer, not on this page. Reading it here is what makes that rule reachable: the
  // sheet used to be handed `false`, so the guard could pop up mid-session.
  //
  // Read, not required: with no provider mounted there is no session running, which is a true
  // answer this page can render. Throwing instead made the whole route blank whenever the planner
  // was mounted outside `Providers` - a render harness, a story, a route added later.
  const timer = useOptionalGlobalTimer()
  const timerState = timer?.state ?? idleTimerState()
  // The day the planner surfaces act on, and the minutes since midnight for the night guard. Both are
  // read on the client so they follow the learner's own clock rather than the server's zone.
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
  // Today's planned blocks, shaped as close-day items and as blocks the conflict rules can move.
  type DayBlockRow = {
    id: number
    date: string
    startMinute?: number
    endMinute?: number
    minutes: number
    label?: string | null
    courseId?: number | null
    /** How the block went: null reads as planned, 'in-progress' and 'done' are set by the focus screen. */
    status?: string | null
    /** Seconds actually run on the block, when it was started. */
    actualSeconds?: number | null
    /** Seconds the block ran before it was paused, so an open block is the one with none of either. */
    partialSeconds?: number | null
  }
  const {
    data: todayBlocks,
    isLoading: blocksLoading,
    isError: blocksFailed,
    error: blocksError,
    refetch: refetchBlocks,
  } = useQuery<{ blocks: DayBlockRow[] }>({
    queryKey: ['planner-blocks', todayKey],
    queryFn: () =>
      apiGet<{ blocks: DayBlockRow[] }>('/api/planner/blocks', { from: todayKey, to: todayKey }),
  })
  const dayItems = useMemo(
    () =>
      (todayBlocks?.blocks ?? []).map((block) => ({
        id: String(block.id),
        taskId: block.courseId ? String(block.courseId) : null,
        date: block.date,
        minutes: block.minutes,
        state: 'pending' as const,
        kind: block.label ?? undefined,
      })),
    [todayBlocks],
  )
  const dayBlocks = useMemo(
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
        })),
    [todayBlocks],
  )
  // Busy time the app actually has: the learner's own academic calendar, read-only (AMB-505).
  const { data: busy, isError: busyFailed } = useQuery<{
    periods: {
      calendarId: string
      startMinute: number
      endMinute: number
      title: string | null
      allDay: boolean
      date: string
    }[]
  }>({
    queryKey: ['planner-busy', todayKey],
    queryFn: () =>
      apiGet<{
        periods: {
          calendarId: string
          startMinute: number
          endMinute: number
          title: string | null
          allDay: boolean
          date: string
        }[]
      }>('/api/planner/busy', { from: todayKey, to: todayKey }),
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

  const { data, isError, error, refetch } = useQuery<PlannerData>({
    queryKey: ['study-plan'],
    queryFn: () => apiGet<PlannerData>('/api/study-plan', { tz: new Date().getTimezoneOffset() }),
  })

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
  const plannedMinutes = useMemo(
    () => (todayBlocks?.blocks ?? []).reduce((total, block) => total + block.minutes, 0),
    [todayBlocks],
  )

  // The same blocks as a list a learner can read: time, what it is for, and the mark the calendar
  // put on it (AMB-505). The label is the block's own, or the course it belongs to.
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
  // GSAP reveal ref for the planner matrix (see the wrapper below).
  const matrixRevealRef = useGsapReveal<HTMLDivElement>()

  // The panel at the top answers the question a learner opens this page with: what is next, how much
  // of today is done, and how many blocks are left. It reads the same rows the day list renders, so
  // the panel cannot disagree with the list under it.
  const nextBlock = useMemo(
    () =>
      [...dayListBlocks]
        .sort((a, b) => a.startMinute - b.startMinute)
        .find((block) => block.endMinute > nowMinute) ?? null,
    [dayListBlocks, nowMinute],
  )
  const doneMinutes = useMemo(
    () =>
      (todayBlocks?.blocks ?? []).reduce((total, block) => {
        if (block.status !== 'done') return total
        const ran =
          typeof block.actualSeconds === 'number' && block.actualSeconds > 0
            ? Math.max(1, Math.floor(block.actualSeconds / 60))
            : block.minutes
        return total + ran
      }, 0),
    [todayBlocks],
  )
  const blocksLeft = (todayBlocks?.blocks ?? []).filter((block) => block.status !== 'done').length

  // Reminder engagement (F-08④): notification clicks vs sends, trailing week.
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
  // Destructive confirmation (S6): removing the saved plan goes through
  // an alert dialog before the DELETE mutation fires.
  const [confirmRemove, setConfirmRemove] = useState(false)

  const savedPlan = data?.savedPlan ?? null

  // seed the form from the saved plan once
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

  // One planned block out of today's list (spec 08.05): the row carries the button, the route
  // removes that block and nothing else, and the day is refetched so the counts and the conflict
  // marks are read again rather than adjusted here.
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

  // The night guard's move answer needs the block that is still open tonight, and a write that really
  // moves it: the block keeps its id, and tomorrow takes it at the earliest free time that holds it.
  // A block with any time on it is not offered, because the route refuses to carry state across days.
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
  // No `onError` here: the sheet catches the rejection so it can tell "tomorrow is full" (409) from a
  // write that failed, and reports the second one itself.
  const moveBlockMutation = useMutation({
    mutationFn: (args: { id: string; date: string }) =>
      apiSend<{ ok: boolean; block: { startMinute: number } }>(
        `/api/planner/blocks/${args.id}`,
        'PATCH',
        { date: args.date },
      ),
    onSuccess: () => {
      // Both readers of the day: this page's list and the today-blocks card, which asks under its own key.
      void qc.invalidateQueries({ queryKey: ['planner-blocks'] })
      void qc.invalidateQueries({ queryKey: ['planner-today-blocks'] })
    },
  })

  const derivedExams = (data?.courses ?? [])
    .filter((c): c is PlannerCourse & { examDate: string } => !!c.examDate)
    .map((c) => ({
      id: c.courseId,
      title: `${c.title} Exam`,
      date: c.examDate,
    }))

  // The header's one line of context: the nearest exam still ahead, and how many days it is away.
  const examsForHeader = data?.exams && data.exams.length > 0 ? data.exams : derivedExams
  const nextExam = examsForHeader
    .filter((exam) => new Date(exam.date).getTime() >= Date.now())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0]
  const daysToExam = nextExam
    ? Math.max(0, Math.ceil((new Date(nextExam.date).getTime() - Date.now()) / 86_400_000))
    : 0

  return (
    // Entrance choreography: the panels rise + fade in on the clay spring, 40ms apart
    // (`staggerDelay`), total <300ms (motion law: transform/opacity only, gated by
    // `motionOK`). SSR renders the final state; the animation is client-only, so hydration
    // output is unchanged.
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

      {/* The one thing this page is opened for: the next block, three measured numbers and one
          Start. Everything else waits behind the disclosure at the bottom. */}
      <MotionSurface
        id="planner.page"
        as="section"
        className="panel space-y-3"
        delayS={staggerDelay(1)}
      >
        <p className="text-xs text-tertiary">
          {nextBlock ? (
            <>
              {t('pln.page.next')} ·{' '}
              {/* The two clock times are one isolated left-to-right run. Without the isolation the
                  neutral dash between them takes the paragraph's direction and an Arabic page reads
                  the block backwards ("18:00–17:00"). */}
              <span dir="ltr" className="inline-block font-mono">
                {t('pln.page.range', {
                  start: hhmm(nextBlock.startMinute),
                  end: hhmm(nextBlock.endMinute),
                })}
              </span>
            </>
          ) : (
            t('pln.page.empty')
          )}
        </p>
        <h2 className="text-lg font-semibold text-strong">
          {nextBlock ? (nextBlock.label ?? t('pln.page.block')) : t('pln.page.clear')}
        </h2>
        <div className="flex flex-wrap items-end gap-6">
          <Measure
            label={t('pln.page.planned')}
            value={String(plannedMinutes)}
            unit={t('pln.page.min')}
          />
          <Measure
            label={t('pln.page.done')}
            value={String(doneMinutes)}
            unit={t('pln.page.min')}
          />
          <Measure label={t('pln.page.left')} value={String(blocksLeft)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {nextBlock ? (
            <Link href={`/focus?block=${nextBlock.id}`} className="btn min-h-[44px]">
              <Play className="h-4 w-4" aria-hidden="true" />
              {t('pln.page.start')}
            </Link>
          ) : (
            <a href="#planner-week" className="btn-secondary min-h-[44px] border">
              {t('pln.page.build')}
            </a>
          )}
        </div>
      </MotionSurface>

      {/* The day itself, labelled once. The card under the label carries its own heading and its
          own counts, so this section adds the order and no second frame around a frame. */}
      <section className="space-y-3" id="planner-today">
        <h2 className="text-sm font-semibold text-strong">{t('pln.page.today')}</h2>

        <ConflictBanner
          blocks={dayBlocks}
          events={busyEvents}
          visibleCalendars={busyCalendars}
          today={todayKey}
          calendarFailed={busyFailed}
        />

        {/* Today's plan is this read. Without it the list below said "Nothing planned for today",
            which is a different statement from "we could not read your plan", and the person
            closes the page believing their day is clear. */}
        {blocksFailed ? (
          <LocalizedLoadFailure
            error={blocksError}
            what={t('failure.what.taskPlanner')}
            onRetry={() => void refetchBlocks()}
          />
        ) : (
          <DayBlockList
            blocks={dayListBlocks}
            events={busyEvents}
            visibleCalendars={busyCalendars}
            today={todayKey}
            calendarFailed={busyFailed}
            loading={blocksLoading}
            deletingId={deletingBlockId}
            onDelete={(block) => {
              void ask({
                title: t('destructive.planner.block.title'),
                confirmLabel: t('destructive.confirm.delete'),
                cancelLabel: t('destructive.confirm.cancel'),
                destructive: true,
              }).then((ok) => {
                if (!ok) return
                setDeletingBlockId(block.id)
                deleteBlockMutation.mutate(Number(block.id))
              })
            }}
          />
        )}
      </section>

      <MotionSurface id="planner.page" delayS={staggerDelay(2)}>
        <section className="space-y-3" id="planner-week">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
            <h2 className="text-sm font-semibold text-strong">{t('pln.page.week')}</h2>
            <p className="text-xs text-tertiary">{t('pln.page.weekDescription')}</p>
          </div>
          {/* GSAP moment for this page: the planner matrix rises in with a capped stagger when it
              scrolls into view. The wrapper above is the framer owner, this inner container is a
              different node. */}
          <div ref={matrixRevealRef}>
            <StudyPlannerMatrix
              plan={savedPlan}
              courses={data?.courses ?? []}
              exams={data?.exams && data.exams.length > 0 ? data.exams : derivedExams}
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
        </section>
      </MotionSurface>

      {/* One labelled disclosure for the planning surfaces that are not today's answer. Closed it is
          a single line; opened it is every panel the page carried before, in the order it had, so
          nothing was removed to make the top of the page calm. */}
      <details className="panel group">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-strong">
          <span>{t('pln.page.more')}</span>
          <span className="flex items-center gap-1 text-xs font-normal text-tertiary">
            <span className="hidden sm:inline">{t('pln.page.moreHint')}</span>
            <ChevronDown
              className="h-4 w-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </span>
        </summary>
        <div className="mt-4 space-y-4">
          {engagement.data?.engagement && engagement.data.engagement.sent > 0 && (
            <p className="text-xs text-tertiary">
              {t('pln.page.engagement', {
                clicked: engagement.data.engagement.clicked,
                sent: engagement.data.engagement.sent,
                pct: engagement.data.engagement.engagementPct,
              })}
            </p>
          )}

          <CalendarSubscriptionCard />

          <CloseOutCard />

          <WorkloadCard />

          <TodayBlocksCard />

          <DeadlinesCard />

          <WeekSuggestionsCard />
          <PlanExportCard />
          <PlanImportCard />

          <MonthCard />

          <RebalanceCard />

          <PlanHistoryCard />

          <CatchUpCard
            blocks={data?.savedPlan?.blocks}
            weeklyMinutes={data?.savedWeeklyMinutes}
            restDay={data?.savedRestDay}
          />

          <DailyTargetCard target={data?.todayTarget} />

          <EnergyCurveCard />

          <ReminderReconcileCard />

          <CloseDaySheet items={dayItems} />

          <ExamWindowBanner
            windows={windows}
            today={todayKey}
            dayMinutes={plannedMinutes}
            items={windowItemsToday}
          />

          <ExamWindowCard
            windows={windows}
            onChange={setWindows}
            paces={data?.paces ?? []}
            today={todayKey}
          />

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

          <ExamPaceLines paces={data?.paces ?? []} />

          {/* S3-25: the SP task-planning board — day columns, capacity %, drag-to-schedule, overdue
              row; calendar events from the S3-27 feed cache. */}
          <TaskPlannerBoard />

          {/* S3-27: subscribe to external calendars (iCal feeds / CalDAV VTODO). Self-contained
              section; device-local list, server-side fetch. */}
          <CalendarSubscriptions />
          <CalendarFeedPanel />
        </div>
      </details>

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

/** One measured number with its label: the row the top panel keeps, and nothing more. */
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

/** A minute count since midnight as the clock reads it. */
const hhmm = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`

/**
 * "Add to calendar" card for the live `/api/calendar.ics` feed. The handler
 * was fully built (exams + weekly plan blocks + review forecast) but had no
 * UI entry point anywhere — this panel is that entry point. `webcal://` is
 * the scheme calendar apps register for; the https fallback covers browsers.
 */
function CalendarSubscriptionCard() {
  const { t } = useAppTranslator()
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
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-ac-text dark:text-indigo-400">
          <CalendarCheck className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-strong">{t('pln.page.calendarTitle')}</h3>
          <p className="text-xs text-tertiary dark:text-faint">{t('pln.page.calendarBody')}</p>
        </div>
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
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? t('pln.page.copied') : t('pln.page.copy')}
        </button>
        {copyFailed && (
          <span role="status" className="text-xs text-rose-700 dark:text-rose-400">
            {t('common.copy.failed')}
          </span>
        )}
      </div>
    </div>
  )
}
