'use client'

/**
 * DayBanners (spec 08.05, AMB-505 and AMB-506): the calendar conflict banner and the exam window badge.
 *
 * Both are read-only views over the core rules. The conflict side reads busy time as occurrences for
 * today, moves the blocks that clash, and names each move; a calendar that could not be read shows the
 * plan unchanged with a banner rather than an empty page (AMB-505 rule 5), and nothing here writes to
 * a calendar (rule 4). The window side shows the merged window, the capacity split and how much work
 * moved past the exam date (AMB-506 rules 2, 4 and 6).
 */
import React, { useMemo } from 'react'
import { CalendarClock, CalendarX2, TriangleAlert } from 'lucide-react'
import {
  applyWindow,
  capacitySplit,
  mergeWindows,
  splitMinutes,
  windowWarning,
  type PlanWindow,
  type WindowItem,
} from '@learning-hub/core/planner/windows'
import { busyForDay, resolveConflicts } from '@learning-hub/core/planner/conflicts'
import { type CalendarEvent, type PlannerBlock } from '@learning-hub/core/planner/conflicts'
import { windowFor } from '@learning-hub/core/planner/windows'
import { useStoredSetting } from '@/lib/settings-store'
import { formatMinuteOfDay } from '@/lib/planner-day-blocks'
import { currentAppLocale, formatCalendarDay } from '@/lib/app-locale'
import { Badge } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

export function ConflictBanner({
  blocks,
  events,
  visibleCalendars,
  today,
  calendarFailed = false,
  dayStartMinute = 0,
  dayEndMinute = 24 * 60,
}: {
  blocks: PlannerBlock[]
  events: CalendarEvent[]
  visibleCalendars: string[]
  today: string
  calendarFailed?: boolean
  dayStartMinute?: number
  dayEndMinute?: number
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const busy = useMemo(
    () => busyForDay(events, today, visibleCalendars),
    [events, today, visibleCalendars],
  )
  const resolved = useMemo(
    () => resolveConflicts(blocks, busy, { dayStartMinute, dayEndMinute }),
    [blocks, busy, dayStartMinute, dayEndMinute],
  )

  if (calendarFailed) {
    return (
      <div
        className="flex items-start gap-2 rounded-lg border border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-xs text-secondary"
        role="status"
      >
        <CalendarX2 aria-hidden className="mt-0.5 h-4 w-4" />
        <span>{t('planner.day.conflictDegraded')}</span>
      </div>
    )
  }

  if (resolved.moved.length === 0 && resolved.unresolved.length === 0) return null

  return (
    <div
      className="space-y-1 rounded-lg border border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-xs"
      role="status"
    >
      <p className="flex items-center gap-2 font-medium">
        <CalendarClock aria-hidden className="h-4 w-4" />
        {t('planner.day.conflictBanner', { count: resolved.moved.length })}
      </p>
      <ul className="space-y-0.5 text-secondary">
        {resolved.moved.slice(0, 5).map((move) => (
          <li key={move.id}>
            {t('planner.day.conflictMoved', {
              from: formatMinuteOfDay(move.fromStartMinute),
              to: formatMinuteOfDay(move.toStartMinute),
            })}
          </li>
        ))}
      </ul>
      {resolved.unresolved.length > 0 ? (
        <p className="flex items-center gap-1 text-status-warning-text">
          <TriangleAlert aria-hidden className="h-3.5 w-3.5" />
          {t('planner.day.conflictUnresolved', { count: resolved.unresolved.length })}
        </p>
      ) : null}
    </div>
  )
}

export function ExamWindowBanner({
  windows,
  today,
  dayMinutes,
  items,
}: {
  windows: PlanWindow[]
  today: string
  dayMinutes: number
  items: WindowItem[]
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const merged = useMemo(() => mergeWindows(windows), [windows])
  const active = windowFor(today, merged.windows)
  const applied = useMemo(() => applyWindow(items, active, dayMinutes), [items, active, dayMinutes])

  if (!active) return null

  const split = splitMinutes(dayMinutes, active)
  const warning = windowWarning(active, items.filter((item) => item.examMaterial).length)
  const merge = merged.merges.find((m) => m.ids.length > 1)

  return (
    <div
      className="space-y-1 rounded-lg border border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-xs"
      role="status"
    >
      <p className="flex flex-wrap items-center gap-2 font-medium">
        <CalendarClock aria-hidden className="h-4 w-4" />
        {t('planner.day.windowTitle')}
        <Badge tone="violet">
          {t('planner.day.windowBadge', {
            name: active.name,
            date: formatCalendarDay(active.to, currentAppLocale()),
          })}
        </Badge>
        <span className="text-secondary">{`${Math.round(capacitySplit(active) * 100)}%`}</span>
      </p>
      <p className="text-secondary">
        {t('planner.day.windowSplit', {
          exam: String(split.examMinutes),
          other: String(split.otherMinutes),
        })}
      </p>
      {applied.deferred.length > 0 ? (
        <p className="text-secondary">
          {t('planner.day.windowDeferred', {
            count: applied.deferred.length,
            date: applied.deferred[0].to,
          })}
        </p>
      ) : null}
      {merge ? (
        <p className="text-secondary">{t('planner.day.windowMerged', { name: merge.name })}</p>
      ) : null}
      {warning ? (
        <p className="flex items-center gap-1 text-status-warning-text">
          <TriangleAlert aria-hidden className="h-3.5 w-3.5" />
          {t('planner.day.windowNoMaterial')}
        </p>
      ) : null}
    </div>
  )
}
