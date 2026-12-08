'use client'

/**
 * Schedule (S3-26) — the 30-day timeline view.
 *
 * One row per day (`GET /api/tasks-schedule?days=30`, batch D): each day's
 * tasks render as BLOCKS SIZED BY ESTIMATE — a block's width is its share
 * of the day's total estimated time (SP's proportional bars), floored so
 * estimate-less tasks stay visible. Deadline-only tasks surface on their
 * deadline day; `deadlinePassed` renders the hard-date flag (S3-63).
 *
 * Tray mode: unscheduled tasks collapse into a tray above the timeline —
 * drag a chip onto a day row to schedule it (PATCH due), drag between days
 * to re-schedule. S3-82 touch fallback: chips are tap-to-arm and day rows
 * tap-to-place (the same drop path — touch has no HTML5 drag). Calendar
 * events (S3-27 feed cache, visible calendars) underline their day's
 * blocks.
 *
 * SSR-safe: queries pending → skeleton; the clock and feed caches are
 * effect-only reads.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, ChevronDown, ChevronRight, Clock } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { loadFeedCache, loadSubscriptions, type CalendarFeedCache } from '@/lib/calendar-feeds'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import {
  studyMinuteToWallMinute,
  moveSessionToNextDay,
  type SessionState,
} from '@learning-hub/core/study-calendar/index'
import { Badge, EmptyState, PageHeader, Skeleton } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppClock, formatAppDate, formatAppNumber } from '@/lib/format'
import { NextSessionCard } from '@/components/schedule/NextSessionCard'
import { cx } from '@/ui/cx'
import { reportWriteFailure } from '@/lib/write-failure'
import './schedule-lane-catalogs'

/** One timed session on a day, as the server places it (minutes from the study-day start). */
interface DaySession {
  id: string
  taskId: number
  title: string
  day: string
  startMinute: number
  endMinute: number
  minutes: number
  trackedMinutes: number
}

/**
 * The wall minute of a calendar event's start, read from the feed's own offset
 * (`2026-12-03T10:00:00+02:00` -> 600). The offset belongs to the event, so this states the hour
 * the feed says instead of converting it into the device's zone; the reader's digits come from
 * formatAppClock where it is printed, which is why this is a minute and not an `HH:MM` string.
 */
function wallMinuteOf(iso: string): number {
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16))
}

/** Two sessions on one day whose minutes collide. */
interface DayOverlap {
  day: string
  a: string
  b: string
  minutes: number
}

interface ScheduleBlock {
  id: number
  title: string
  estimateMs: number | null
  trackedMs: number
  priority: string
  deadline: string | null
  deadlinePassed: boolean
  due: string | null
  dueWithTime: boolean
}
interface ScheduleDay {
  day: string
  trackedMs: number
  blocks: ScheduleBlock[]
  /** Cards due on this study day, overdue ones on their own day. */
  dueCount: number
  sessions: DaySession[]
  overlaps: DayOverlap[]
  missedCount: number
  plannedMinutes: number
  past: boolean
  states: Record<string, SessionState>
}
interface ScheduleTotals {
  dueToday: number
  dueInRange: number
  sessions: number
  missed: number
  overlaps: number
  plannedMinutes: number
}
/** Where the sessions that never happened could go next, as the read proposes it. */
interface BacklogPlan {
  message: string
  hitHorizon: boolean
  moves: Array<{ taskId: number; title: string; toDay: string; due: string; timeMinute: number }>
  leftOver: Array<{ taskId: number; title: string }>
}

interface ScheduleResponse {
  today: string
  zone: string
  dayStartHour: number
  nowMinute: number
  totals: ScheduleTotals
  days: ScheduleDay[]
  backlog: BacklogPlan
  overdue: Array<{
    id: number
    title: string
    due: string | null
    estimateMs: number | null
    day: string
    daysLate: number
  }>
}
interface TasksResponse {
  tasks: Array<{ id: number; title: string; due: string | null }>
}

/** The four session states as keys, so a state word never comes from core's English. */
const SESSION_STATE_KEYS: Record<SessionState, string> = {
  done: 't1s.state.done',
  running: 't1s.state.running',
  missed: 't1s.state.missed',
  upcoming: 't1s.state.upcoming',
}

/** Colour for a session's state, so a missed block cannot read like a finished one. */
const STATE_CLASS: Record<SessionState, string> = {
  done: 'text-status-success-text',
  running: 'text-ac-text',
  missed: 'text-danger-text',
  upcoming: 'text-tertiary',
}

/**
 * A block's width share of its day row, in percent — its estimate over the
 * day's total (floored at 14% so estimate-less tasks stay grabbable),
 * clamped to 100.
 */
export function blockShare(estimateMs: number | null, dayTotalMs: number): number {
  if (dayTotalMs <= 0 || estimateMs === null || estimateMs <= 0) return 14
  return Math.max(14, Math.min(100, Math.round((estimateMs / dayTotalMs) * 100)))
}

/**
 * `Mon 09/03` label for a day key, in the reader's language and digits.
 *
 * The weekday name comes from the app's date formatter instead of a Latin array:
 * an Arabic reader saw `Tue`/`Wed`/`Thu` on every row of an otherwise Arabic
 * page. The two numbers are formatted from the day key's own parts, so the label
 * keeps the `dd/mm` shape the row is sized for in whichever numerals the reader
 * chose.
 */
export function dayLabel(day: string): string {
  const date = new Date(`${day}T12:00:00.000Z`)
  const weekday = formatAppDate(date, { weekday: 'short', timeZone: 'UTC' })
  const dd = formatAppNumber(Number(day.slice(8, 10)), {
    minimumIntegerDigits: 2,
    useGrouping: false,
  })
  const mm = formatAppNumber(Number(day.slice(5, 7)), {
    minimumIntegerDigits: 2,
    useGrouping: false,
  })
  return `${weekday} ${dd}/${mm}`
}

export default function SchedulePage() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  // The learner's own day: the zone and the day-start hour decide which day a
  // row is, so the page asks the resolver instead of reading a UTC prefix.
  const prefs = useCalendarPrefs()
  const [trayOpen, setTrayOpen] = useState(true)
  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null)
  const [feedCache, setFeedCache] = useState<CalendarFeedCache[]>([])
  const [visibleSubIds, setVisibleSubIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    setFeedCache(loadFeedCache())
    setVisibleSubIds(
      new Set(
        loadSubscriptions()
          .filter((s) => s.visible)
          .map((s) => s.id),
      ),
    )
  }, [])

  const scheduleQ = useQuery({
    queryKey: ['tasks-schedule', prefs.zone, prefs.dayStartHour],
    queryFn: () =>
      apiGet<ScheduleResponse>(
        // 31 rows: yesterday, then the 30 days ahead. Yesterday is where missed
        // work is visible on the day it was missed, not only in the overdue strip.
        `/api/tasks-schedule?days=31&lookback=1&zone=${encodeURIComponent(prefs.zone)}&dayStartHour=${prefs.dayStartHour}`,
      ),
  })
  const tasksQ = useQuery({
    queryKey: ['tasks', 'tray'],
    queryFn: () => apiGet<TasksResponse>('/api/tasks?parentId=top'),
  })

  function invalidate(): void {
    void qc.invalidateQueries({ queryKey: ['tasks-schedule'] })
    void qc.invalidateQueries({ queryKey: ['tasks'] })
  }

  const scheduleM = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.yourScheduleChange'),
    mutationFn: (args: { id: number; due: string }) =>
      apiSend(`/api/tasks/${args.id}`, 'PATCH', { due: args.due, dueWithTime: false }),
    onSuccess: invalidate,
  })

  // The repair for an overlap: the later of the two sessions goes to the next day
  // at its own wall time, so a 10:00 session stays a 10:00 session.
  // The plan for the sessions that never happened. Sequential on purpose: it is a
  // handful of task updates, and firing them together buys nothing.
  const applyBacklogM = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.scheduleChange'),
    mutationFn: async (moves: Array<{ id: number; due: string }>) => {
      for (const move of moves) {
        await apiSend(`/api/tasks/${move.id}`, 'PATCH', { due: move.due, dueWithTime: true })
      }
    },
    onSuccess: invalidate,
  })

  const moveSessionM = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.scheduleChange'),
    mutationFn: (args: { id: number; due: string }) =>
      apiSend(`/api/tasks/${args.id}`, 'PATCH', { due: args.due, dueWithTime: true }),
    onSuccess: invalidate,
  })

  const days = scheduleQ.data?.days ?? []
  const overdue = scheduleQ.data?.overdue ?? []
  const today = scheduleQ.data?.today ?? ''
  const totals = scheduleQ.data?.totals
  const backlog = scheduleQ.data?.backlog
  const dayStartHour = scheduleQ.data?.dayStartHour ?? prefs.dayStartHour
  const tray = useMemo(
    () => (tasksQ.data?.tasks ?? []).filter((t) => t.due === null),
    [tasksQ.data],
  )
  const loading = scheduleQ.isLoading || tasksQ.isLoading

  function dropOn(day: string): void {
    if (draggingTaskId === null) return
    scheduleM.mutate({ id: draggingTaskId, due: day })
    setDraggingTaskId(null)
  }

  const visibleEvents = useMemo(() => {
    const out: Array<{ uid: string; title: string; day: string; startMinute: number | null }> = []
    for (const feed of feedCache) {
      if (!visibleSubIds.has(feed.subscriptionId)) continue
      for (const event of feed.events) {
        const day = event.start.slice(0, 10)
        if (!days.some((d) => d.day === day)) continue
        out.push({
          uid: event.uid,
          title: event.title,
          day,
          startMinute: event.allDay ? null : wallMinuteOf(event.start),
        })
      }
    }
    return out
  }, [feedCache, visibleSubIds, days])

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-24 pt-4">
      <PageHeader title={t('t1s.page.title')} subtitle={t('t1s.page.subtitle', { days: 30 })} />
      {/* The day the rows are built on, so a wrong zone is visible instead of
          silently shifting every row. */}
      <p className="mb-3 text-xs text-tertiary">
        {prefs.zone} · {t('t1s.meta.dayStart', { clock: formatAppClock(dayStartHour * 60) })}
        {totals ? ` · ${t('t1s.meta.dueToday', { count: totals.dueToday })}` : ''}
        {totals && totals.missed > 0 ? ` · ${t('t1s.meta.missed', { count: totals.missed })}` : ''}
        {totals && totals.overlaps > 0
          ? ` · ${t('t1s.meta.overlapping', { count: totals.overlaps })}`
          : ''}
      </p>

      {/* What to do next, sized from the learner's own review history (T1 done table). */}
      <NextSessionCard />

      {/* Tray mode — unscheduled tasks collapse into a drag source. */}
      <div className="panel mb-4 rounded-xl">
        <button
          type="button"
          onClick={() => setTrayOpen((v) => !v)}
          aria-expanded={trayOpen}
          className="flex min-h-[44px] w-full items-center gap-2 px-3 py-2 text-start text-sm font-semibold text-strong"
        >
          {trayOpen ? (
            <ChevronDown className="size-4" aria-hidden />
          ) : (
            <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden />
          )}
          {t('t1s.tray.toggle', { count: tray.length })}
        </button>
        {trayOpen && (
          <ul className="flex flex-wrap gap-1.5 border-t border-neutral-200 px-3 py-2 dark:border-(--hub-border)">
            {tray.map((t) => (
              <li
                key={t.id}
                draggable
                onDragStart={() => setDraggingTaskId(t.id)}
                onClick={() => setDraggingTaskId((prev) => (prev === t.id ? null : t.id))}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return
                  // Space would scroll the page under the chip.
                  e.preventDefault()
                  setDraggingTaskId((prev) => (prev === t.id ? null : t.id))
                }}
                aria-pressed={draggingTaskId === t.id}
                className={cx(
                  'cursor-grab rounded-full bg-neutral-100 px-3 py-1.5 text-sm text-body dark:bg-(--hub-panel-2)',
                  draggingTaskId === t.id && 'opacity-50 ring-2 ring-(--ac-strong)',
                )}
              >
                {t.title}
              </li>
            ))}
            {tray.length === 0 && <li className="text-sm text-tertiary">{t('t1s.tray.empty')}</li>}
          </ul>
        )}
      </div>

      {backlog && backlog.moves.length > 0 && (
        // The sessions that never happened still have to fit somewhere. The read
        // proposes the days with room; this is the learner accepting it.
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2">
          <p className="min-w-0 flex-1 text-sm text-status-warning-text">{backlog.message}</p>
          <button
            type="button"
            onClick={() =>
              applyBacklogM.mutate(backlog.moves.map((m) => ({ id: m.taskId, due: m.due })))
            }
            disabled={applyBacklogM.isPending}
            className="shrink-0 rounded-full bg-amber-500/20 px-3 py-1 text-sm font-medium text-status-warning-text disabled:opacity-60"
          >
            {applyBacklogM.isPending
              ? t('t1s.backlog.moving')
              : t('t1s.backlog.move', { count: backlog.moves.length })}
          </button>
        </div>
      )}

      {overdue.length > 0 && (
        <div className="mb-4 rounded-xl border border-danger-text/40 bg-rose-600/10 px-3 py-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-danger-text">
            <Clock className="size-4" aria-hidden />
            {t('t1s.overdue.title', { count: overdue.length })}
          </p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {overdue.map((t) => (
              <li
                key={t.id}
                draggable
                onDragStart={() => setDraggingTaskId(t.id)}
                className="flex max-w-full cursor-grab items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm text-danger-text dark:bg-(--hub-panel-2)"
              >
                <span
                  dir="auto"
                  className="min-w-0 truncate max-sm:line-clamp-2 max-sm:whitespace-normal"
                >
                  {t.title}
                </span>
                <span className="shrink-0 text-xs text-tertiary">
                  {t('t1s.overdue.late', { count: t.daysLate })}
                </span>
                {today !== '' && (
                  <button
                    type="button"
                    onClick={() => scheduleM.mutate({ id: t.id, due: today })}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-(--ac-soft) px-3 text-xs font-medium text-(--ac-deep)"
                  >
                    {t('t1s.overdue.moveToday')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {loading ? (
        <ul className="flex flex-col gap-2" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-20 w-full rounded-xl" />
            </li>
          ))}
        </ul>
      ) : scheduleQ.isError || tasksQ.isError ? (
        // A week that failed to load is not a free week: the empty state below would
        // tell someone their schedule is clear.
        <LoadFailure
          error={scheduleQ.error ?? tasksQ.error}
          what="failure.what.schedule"
          onRetry={() => {
            void scheduleQ.refetch()
            void tasksQ.refetch()
          }}
        />
      ) : days.every((d) => d.blocks.length === 0) && tray.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-8" aria-hidden />}
          title={t('t1s.empty.title')}
        >
          {t('t1s.empty.body')}
        </EmptyState>
      ) : (
        <ol className="flex flex-col gap-2">
          {days.map((d) => {
            const totalEstimate = d.blocks.reduce((sum, b) => sum + (b.estimateMs ?? 0), 0)
            const dayEvents = visibleEvents.filter((e) => e.day === d.day)
            return (
              <li key={d.day}>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => dropOn(d.day)}
                  onClick={() => dropOn(d.day)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return
                    // Space would scroll the page under the focused day.
                    e.preventDefault()
                    dropOn(d.day)
                  }}
                  aria-label={t('schedule.day.dropHint', { day: dayLabel(d.day) })}
                  className={cx(
                    'panel rounded-xl px-3 py-2',
                    draggingTaskId !== null && 'ring-1 ring-(--ac-strong)',
                    d.day === today && 'border-2 border-(--ac-strong)',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-strong">
                      {dayLabel(d.day)}
                      {d.day === today && (
                        <span className="text-tertiary"> · {t('t1s.day.today')}</span>
                      )}
                    </p>
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {d.dueCount > 0 && (
                        <Badge tone="accent">{t('t1s.badge.due', { count: d.dueCount })}</Badge>
                      )}
                      {d.missedCount > 0 && (
                        <Badge tone="danger">
                          {t('t1s.badge.missed', { count: d.missedCount })}
                        </Badge>
                      )}
                      {d.overlaps.length > 0 && (
                        <Badge tone="warning">
                          {t('t1s.badge.overlap', { count: d.overlaps.length })}
                        </Badge>
                      )}
                      {d.trackedMs > 0 && (
                        <Badge tone="neutral">
                          {t('t1s.badge.tracked', { minutes: Math.round(d.trackedMs / 60_000) })}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {d.blocks.length > 0 ? (
                    <div className="mt-1.5 flex h-11 gap-1">
                      {d.blocks.map((b) => (
                        <div
                          key={b.id}
                          draggable
                          onDragStart={() => setDraggingTaskId(b.id)}
                          style={{ flexBasis: `${blockShare(b.estimateMs, totalEstimate)}%` }}
                          className={cx(
                            'flex min-w-0 cursor-grab flex-col justify-center overflow-hidden rounded-lg px-2 text-xs',
                            b.deadlinePassed
                              ? 'bg-rose-600/15 text-danger-text'
                              : 'bg-neutral-100 text-body dark:bg-(--hub-panel-2)',
                            draggingTaskId === b.id && 'opacity-50',
                          )}
                          title={`${b.title}${b.estimateMs !== null ? ` — ${t('t1s.block.estimate', { minutes: Math.round(b.estimateMs / 60_000) })}` : ''}`}
                        >
                          <span dir="auto" className="truncate font-medium">
                            {b.title}
                          </span>
                          {b.estimateMs !== null && (
                            <span className="truncate text-tertiary">
                              {t('t1s.minutes', { minutes: Math.round(b.estimateMs / 60_000) })}
                              {b.deadline !== null && b.deadlinePassed
                                ? ` · ${t('t1s.block.deadlinePassed')}`
                                : ''}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-tertiary">{t('t1s.day.open')}</p>
                  )}
                  {d.sessions.length > 0 && (
                    // Timed work, in its own hour. Two of these on the same hour
                    // is the overlap badge above; a past one with nothing tracked
                    // reads as missed, not as today's work.
                    <ul className="mt-1.5 flex flex-col gap-0.5 border-t border-neutral-200 pt-1.5 dark:border-(--hub-border)">
                      {d.sessions.map((s) => (
                        <li key={s.id} className="flex items-center gap-1.5 text-xs">
                          <span className="font-medium tabular-nums text-body">
                            {formatAppClock(studyMinuteToWallMinute(s.startMinute, dayStartHour))}
                          </span>
                          <span dir="auto" className="min-w-0 flex-1 truncate text-tertiary">
                            {s.title}
                          </span>
                          <span className="shrink-0 text-tertiary">
                            {t('t1s.minutes', { minutes: s.minutes })}
                          </span>
                          <span
                            className={cx(
                              'shrink-0 text-10 font-semibold uppercase tracking-wide',
                              STATE_CLASS[d.states[s.id] ?? 'upcoming'],
                            )}
                          >
                            {t(SESSION_STATE_KEYS[d.states[s.id] ?? 'upcoming'])}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {d.overlaps.length > 0 && (
                    // Two sessions promised at one time. The badge above names the
                    // count; this names the pair and offers the smallest move that
                    // separates them.
                    <ul className="mt-1.5 flex flex-col gap-1 rounded-lg bg-amber-500/10 px-2 py-1.5">
                      {d.overlaps.map((o) => {
                        const later = d.sessions.find((s) => s.id === o.b)
                        if (!later) return null
                        return (
                          <li
                            key={`${o.a}-${o.b}`}
                            className="flex items-center gap-1.5 text-xs text-status-warning-text"
                          >
                            <span className="min-w-0 flex-1 truncate">
                              {t('t1s.overlap.line', { minutes: o.minutes, title: later.title })}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                moveSessionM.mutate({
                                  id: later.taskId,
                                  due: moveSessionToNextDay(later, prefs.zone, dayStartHour).due,
                                })
                              }
                              className="shrink-0 rounded-full bg-amber-500/20 px-2 py-0.5 font-medium"
                            >
                              {t('t1s.overlap.moveTomorrow')}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {dayEvents.length > 0 && (
                    <ul className="mt-1.5 flex flex-col gap-0.5 border-t border-neutral-200 pt-1.5 dark:border-(--hub-border)">
                      {dayEvents.map((ev) => (
                        <li key={ev.uid} className="flex items-center gap-1 text-xs text-tertiary">
                          <CalendarDays className="size-3 shrink-0" aria-hidden />
                          {ev.startMinute !== null && (
                            <span className="font-medium">{formatAppClock(ev.startMinute)}</span>
                          )}
                          <span dir="auto" className="min-w-0 flex-1 truncate">
                            {ev.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
