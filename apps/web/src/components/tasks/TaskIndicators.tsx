'use client'

/**
 * Task indicator badges (S3-45) — the estimated-vs-spent, priority and
 * deadline signals shared by every task surface (Today/Inbox rows, detail
 * panel, boards, summary tables). One definition so a tone change lands
 * everywhere at once; pure helpers are exported for unit tests.
 *
 * Tone law (one hue per meaning): over-budget time and passed deadlines are
 * the danger hue; "close to budget" / "deadline within 3 days" are the
 * warning hue; everything else stays neutral.
 */
import React from 'react'
import { CalendarClock, Clock, Flag } from 'lucide-react'
import { formatTrackedDuration } from '@learning-hub/core/i18n'
import { Badge } from '@/ui'
import { createAppTranslator } from '@/lib/app-translator'
import { formatDurationMs } from '@/lib/interval-label'
import { describePriority, type TaskPriority } from '@learning-hub/core/tasks'
import { useTasksText } from './use-tasks-text'
import { useTasksText } from './use-tasks-text'
import { formatCalendarDay } from '@/lib/app-locale'

/** Total tracked ms across a task's per-day map. */
export function spentTotal(timeSpentOnDay: Record<string, number>): number {
  return Object.values(timeSpentOnDay).reduce((a, b) => a + b, 0)
}

/** Backward-compatible pure entry point; UI callers pass their reactive translator. */
export function humanMs(ms: number, t = createAppTranslator('en', 'latn').t): string {
  return formatDurationMs(ms, t)
}

/** Share of the estimate already spent (null without an estimate). */
export function estimateProgressFraction(
  estimateMs: number | null,
  spentMs: number,
): number | null {
  if (estimateMs === null || estimateMs <= 0) return null
  return Math.max(0, spentMs) / estimateMs
}

/** Badge tone for the estimate-vs-spent signal (SP's over-budget color). */
export function estimateBudgetTone(
  estimateMs: number | null,
  spentMs: number,
): 'danger' | 'warning' | 'neutral' {
  const fraction = estimateProgressFraction(estimateMs, spentMs)
  if (fraction === null) return 'neutral'
  if (fraction > 1) return 'danger'
  if (fraction >= 0.8) return 'warning'
  return 'neutral'
}

/** Deadline state: passed (danger), within URGENT_WINDOW_DAYS (warning), none. */
export function deadlineUrgency(
  deadline: string | null,
  today: string,
): 'passed' | 'soon' | 'none' {
  if (deadline === null) return 'none'
  if (deadline < today) return 'passed'
  const days = Math.round((Date.parse(deadline) - Date.parse(today)) / 86_400_000)
  return days <= 3 ? 'soon' : 'none'
}

/** How many days remain until the deadline (negative = overdue). */
export function deadlineDaysLeft(deadline: string, today: string): number {
  return Math.round((Date.parse(deadline) - Date.parse(today)) / 86_400_000)
}

/**
 * `spent / estimate` time badge — the SP "estimated vs spent" indicator.
 * Renders nothing when there is neither an estimate nor tracked time.
 */
export function EstimateSpentBadge({
  estimateMs,
  spentMs,
}: {
  estimateMs: number | null
  spentMs: number
}) {
  const { t, locale, numerals } = useTasksText()
  if (estimateMs === null && spentMs <= 0) return null
  const time = (ms: number) => formatTrackedDuration(ms, locale, numerals, 'narrow')
  const parts: string[] = []
  if (spentMs > 0 || estimateMs === null) parts.push(time(spentMs))
  if (estimateMs !== null) parts.push(t('taskspanels.ind-of', { time: time(estimateMs) }))
  return (
    <Badge tone={estimateBudgetTone(estimateMs, spentMs)}>
      <Clock className="size-3" aria-hidden />
      {parts.join(' ')}
    </Badge>
  )
}

const PRIORITY_TONE: Record<string, 'danger' | 'warning' | 'neutral'> = {
  low: 'neutral',
  medium: 'warning',
  high: 'danger',
}

/**
 * Priority indicator — "High priority" and friends, from the shared `describePriority`;
 * `none` renders nothing (calm). The old chips said `p1`/`p2`/`p3`, which is SP's
 * short code and reads as jargon anywhere a learner is looking at their own task.
 */
export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const { t } = useTasksText()
  if (priority === 'none') return null
  // The shared `describePriority` returns English. A page that is otherwise in Arabic cannot use
  // it for the badge, so the lane's own line is the label and the shared wording is only the
  // fallback for a priority the catalog does not name.
  const key = `taskspanels.priority-badge-${priority}`
  const line = t(key)
  const label = line === key ? describePriority(priority) : line
  if (label === '') return null
  return (
    <Badge tone={PRIORITY_TONE[priority] ?? 'neutral'}>
      <Flag className="size-3" aria-hidden />
      {label}
    </Badge>
  )
}

/** Deadline badge — counts down, warns inside 3 days, danger once passed. */
export function DeadlineBadge({
  deadline,
  today,
  locale,
  numerals,
}: {
  deadline: string | null
  today: string
  /** The reader's language, for the passed day (audit #3198). */
  locale: string
  numerals: string | null
}) {
  const { t } = useTasksText()
  const urgency = deadlineUrgency(deadline, today)
  if (urgency === 'none' || deadline === null) return null
  const daysLeft = deadlineDaysLeft(deadline, today)
  return (
    <Badge tone={urgency === 'passed' ? 'danger' : 'warning'}>
      <CalendarClock className="size-3" aria-hidden />
      {urgency === 'passed'
        ? t('taskspanels.ind-deadline-passed', {
            date: formatCalendarDay(deadline, locale, numerals),
          })
        : t('taskspanels.ind-deadline-in', { count: daysLeft })}
    </Badge>
  )
}
