'use client'

import React from 'react'

/**
 * Study planner (M4): minutes per week + rest day → an optimal weekly template built
 * from the REAL course workload (remaining hours, exam pressure). Exportable
 * as an .ics calendar file (all-day study blocks for the next 8 weeks).
 */
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, CalendarCheck, Copy, Check } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { LoadFailure, PageHeader } from '@/ui'
import { staggerDelay } from '@/lib/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'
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
import type { DailyTarget } from '@learning-hub/core'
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
import { MotionSurface } from '@/motion'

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
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const { t: tShared } = useAppTranslator(locale ?? 'en')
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
  }
  const { data: todayBlocks, isLoading: blocksLoading } = useQuery<{ blocks: DayBlockRow[] }>({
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

  const derivedExams = (data?.courses ?? [])
    .filter((c): c is PlannerCourse & { examDate: string } => !!c.examDate)
    .map((c) => ({
      id: c.courseId,
      title: `${c.title} Exam`,
      date: c.examDate,
    }))

  return (
    // Entrance choreography: the four blocks rise + fade in on the clay spring,
    // 40ms apart (`staggerDelay`), total <300ms (motion law: transform/opacity
    // only, gated by `motionOK`). SSR renders the final state; the animation is
    // client-only, so hydration output is unchanged. The engagement line is
    // wrapped inside its conditional so the wrapper only exists once the query
    // delivers data (no empty-div rhythm shift while it is absent).
    <div className="space-y-6">
      <MotionSurface id="planner.page">
        <PageHeader
          icon={<CalendarPlus className="h-6 w-6 text-indigo-400" />}
          title={tShared('planner.page.title')}
          subtitle={tShared('planner.page.subtitle')}
        />
      </MotionSurface>

      <MotionSurface id="planner.page" delayS={staggerDelay(1)}>
        <CalendarSubscriptionCard />
      </MotionSurface>

      {engagement.data?.engagement && engagement.data.engagement.sent > 0 && (
        <MotionSurface id="planner.page" as="div" delayS={staggerDelay(2)}>
          <p className="text-xs text-tertiary">
            Reminder engagement (7 days): {engagement.data.engagement.clicked} of{' '}
            {engagement.data.engagement.sent} notifications opened (
            {engagement.data.engagement.engagementPct}%).
          </p>
        </MotionSurface>
      )}

      {isError && (
        <LoadFailure
          error={error}
          what={tShared('planner.failure.what')}
          onRetry={() => void refetch()}
        />
      )}

      {!isError && (
        <>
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

          <ConflictBanner
            blocks={dayBlocks}
            events={busyEvents}
            visibleCalendars={busyCalendars}
            today={todayKey}
            calendarFailed={busyFailed}
          />

          <DayBlockList
            blocks={dayListBlocks}
            events={busyEvents}
            visibleCalendars={busyCalendars}
            today={todayKey}
            calendarFailed={busyFailed}
            loading={blocksLoading}
          />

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

          <NightGuardSheet today={todayKey} nowMinute={nowMinute} sessionRunning={false} />

          <ExamPaceLines paces={data?.paces ?? []} />
        </>
      )}

      <MotionSurface id="planner.page" delayS={staggerDelay(3)}>
        {/* GSAP moment for this page: the planner matrix rises in with a capped
            stagger when it scrolls into view — the wrapper above is the framer
            owner, this inner container is a different node. */}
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
      </MotionSurface>

      {/* S3-25: the SP task-planning board — day columns, capacity %, drag-to-
          schedule, overdue row; calendar events from the S3-27 feed cache. */}
      <TaskPlannerBoard />

      {/* S3-27: subscribe to external calendars (iCal feeds / CalDAV VTODO).
          Self-contained section; device-local list, server-side fetch. */}
      <CalendarSubscriptions />
      <CalendarFeedPanel />

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{tShared('planner.remove.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              The weekly template and its calendar blocks are deleted. You can rebuild a new plan
              any time — your courses and progress are not touched.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tShared('planner.remove.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={removeMutation.isPending}
              onClick={() => {
                setConfirmRemove(false)
                removeMutation.mutate()
              }}
            >
              Remove plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/**
 * "Add to calendar" card for the live `/api/calendar.ics` feed. The handler
 * was fully built (exams + weekly plan blocks + review forecast) but had no
 * UI entry point anywhere — this panel is that entry point. `webcal://` is
 * the scheme calendar apps register for; the https fallback covers browsers.
 */
function CalendarSubscriptionCard() {
  const [copied, setCopied] = useState(false)
  const locale = useStoredSetting<string>('language.locale')
  const { t: tShared } = useAppTranslator(locale ?? 'en')
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const feedUrl = origin ? `${origin}/api/calendar.ics` : '/api/calendar.ics'
  const webcalUrl = feedUrl.replace(/^https?:/, 'webcal:')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard unavailable (e.g. insecure context) — the anchor still works */
    }
  }

  return (
    <div className="panel flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-ac-text dark:text-indigo-400">
          <CalendarCheck className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-strong">{tShared('planner.calendar.title')}</h3>
          <p className="text-xs text-tertiary dark:text-faint">
            {tShared('planner.calendar.body')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <a
          href={webcalUrl}
          className="btn min-h-[44px]"
          aria-label="Subscribe to the study calendar feed"
        >
          Subscribe
        </a>
        <button
          type="button"
          onClick={() => void copy()}
          className="btn-secondary min-h-[44px] border"
          aria-label="Copy URL for the calendar feed"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy URL'}
        </button>
      </div>
    </div>
  )
}
