'use client'

/**
 * DayBlockList (spec 08.05, AMB-501 and AMB-505): today's plan as the blocks it is made of.
 *
 * The day surfaces could say "3 blocks moved off busy time" but a learner could not see which block,
 * or when it now runs. This lists today's blocks in the order they happen, each with its time, its
 * label and the mark the calendar put on it: moved, with where it went, or unplaceable, with the
 * reason. Blocks are listed at the time they were planned for, and the mark carries the move, so the
 * list and the banner tell the same story instead of two different ones.
 *
 * Three states that are not the happy path, all shown rather than hidden: nothing planned today, the
 * plan still being read, and a calendar that could not be read (the list still shows, without marks,
 * which is the rule for AMB-505 rule 5).
 */
import React, { useMemo } from 'react'
import { CalendarClock, Trash2, TriangleAlert } from 'lucide-react'
import { busyForDay, resolveConflicts } from '@learning-hub/core/planner/conflicts'
import type { CalendarEvent, PlannerBlock } from '@learning-hub/core/planner/conflicts'
import { useStoredSetting } from '@/lib/settings-store'
import {
  blockMinutes,
  blocksInTimeOrder,
  conflictMarks,
  formatMinuteOfDay,
} from '@/lib/planner-day-blocks'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

/** Whole minutes of a seconds value; a started second counts as one so a short session still shows. */
const minutesOf = (seconds: number) => (seconds > 0 ? Math.max(1, Math.floor(seconds / 60)) : 0)

export interface DayBlock extends PlannerBlock {
  /** What the block is for: a task label, a course name, or nothing. */
  label?: string | null
  /** How the block went: null reads as planned, `in-progress` and `done` are set by the focus screen. */
  status?: string | null
  /** Seconds the block actually ran, when it finished. */
  actualSeconds?: number | null
  /** Seconds it ran before a pause, so an open block is the one with neither figure. */
  partialSeconds?: number | null
}

export function DayBlockList({
  blocks,
  events,
  visibleCalendars,
  today,
  calendarFailed = false,
  loading = false,
  dayStartMinute = 0,
  dayEndMinute = 24 * 60,
  onDelete,
  deletingId = null,
  pendingIds,
}: {
  blocks: DayBlock[]
  events: CalendarEvent[]
  visibleCalendars: string[]
  today: string
  calendarFailed?: boolean
  loading?: boolean
  dayStartMinute?: number
  dayEndMinute?: number
  /**
   * Remove this one block. Optional, because the list is also rendered where nothing may be written
   * (the planner directions preview): without a handler the row has no button rather than a dead one.
   */
  onDelete?: (block: DayBlock) => void
  /** The block whose delete is in flight, so its own button is the one that reads as busy. */
  deletingId?: string | null
  /**
   * Blocks whose session time has not reached the server yet (F15 rule 7). The row says so instead
   * of showing a number that has not been written.
   */
  pendingIds?: ReadonlySet<string>
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const ordered = useMemo(() => blocksInTimeOrder(blocks), [blocks])
  const marks = useMemo(() => {
    if (calendarFailed) return {}
    const busy = busyForDay(events, today, visibleCalendars)
    const resolved = resolveConflicts(ordered, busy, { dayStartMinute, dayEndMinute })
    return conflictMarks(resolved.moved, resolved.unresolved)
  }, [calendarFailed, events, today, visibleCalendars, ordered, dayStartMinute, dayEndMinute])

  const plannedMinutes = useMemo(
    () => ordered.reduce((total, block) => total + blockMinutes(block), 0),
    [ordered],
  )

  return (
    <section className="rounded-lg border border-neutral-200 dark:border-(--hub-border) px-3 py-3">
      <header className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-strong">{t('planner.day.blocksTitle')}</h2>
        {ordered.length > 0 ? (
          <p className="text-xs text-tertiary">
            {t(ordered.length === 1 ? 'planner.day.blocksCountOne' : 'planner.day.blocksCount', {
              count: ordered.length,
              minutes: plannedMinutes,
            })}
          </p>
        ) : null}
      </header>

      {loading ? (
        <p className="text-xs text-secondary" role="status">
          {t('planner.day.blocksLoading')}
        </p>
      ) : ordered.length === 0 ? (
        <div className="space-y-0.5">
          <p className="text-sm">{t('planner.day.blocksEmpty')}</p>
          <p className="text-xs text-tertiary">{t('planner.day.blocksEmptyHint')}</p>
        </div>
      ) : (
        <ul className="space-y-1">
          {ordered.map((block) => {
            const mark = marks[block.id]
            return (
              <li
                key={block.id}
                className="rounded-md border border-neutral-200 dark:border-(--hub-border) px-2.5 py-1.5"
              >
                {/* The time, the minutes and the moved mark share one meta line and the label gets
                    the line under it. One shape for every row, so a short label and a long one no
                    longer wrap differently from each other. */}
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span className="font-mono text-xs text-secondary" dir="ltr">
                    {t('planner.day.blocksRange', {
                      from: formatMinuteOfDay(block.startMinute),
                      to: formatMinuteOfDay(block.endMinute),
                    })}
                  </span>
                  <span className="text-xs text-tertiary">
                    {t('planner.day.blocksMinutes', { minutes: blockMinutes(block) })}
                  </span>
                  {/* What the session actually ran, when it ran: the plan's number alone let a
                      finished block read as if nothing had happened (F15). */}
                  {block.status === 'done' && (block.actualSeconds ?? 0) > 0 ? (
                    <span className="text-xs text-secondary">
                      {t('focWriteBack.done', { n: minutesOf(block.actualSeconds ?? 0) })}
                    </span>
                  ) : (block.partialSeconds ?? 0) > 0 ? (
                    <span className="text-xs text-secondary">
                      {t('focWriteBack.partial', { n: minutesOf(block.partialSeconds ?? 0) })}
                    </span>
                  ) : null}
                  {pendingIds?.has(block.id) ? (
                    <span className="text-xs text-tertiary">{t('focWriteBack.pending')}</span>
                  ) : null}
                  {mark?.kind === 'moved' ? (
                    <span
                      className="flex items-center gap-1 text-xs text-secondary"
                      aria-label={t('planner.day.blocksMovedLong', {
                        from: formatMinuteOfDay(mark.fromStartMinute ?? block.startMinute),
                        to: formatMinuteOfDay(mark.toStartMinute ?? block.startMinute),
                      })}
                    >
                      <CalendarClock aria-hidden className="h-3.5 w-3.5" />
                      {t('planner.day.blocksMovedLabel')}
                      {/* The two clock times are isolated and read left to right, so an Arabic sentence
                        does not flip them into "09:30 to 09:00". */}
                      <bdi dir="ltr" className="font-mono">
                        {`${formatMinuteOfDay(mark.fromStartMinute ?? block.startMinute)}\u2013${formatMinuteOfDay(
                          mark.toStartMinute ?? block.startMinute,
                        )}`}
                      </bdi>
                    </span>
                  ) : mark?.kind === 'unresolved' ? (
                    <span className="flex items-center gap-1 text-xs text-status-warning-text">
                      <TriangleAlert aria-hidden className="h-3.5 w-3.5" />
                      {t('planner.day.blocksUnresolved')}
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex items-start justify-between gap-2">
                  <div className="min-w-0 text-sm">
                    {block.label?.trim() ? block.label : t('planner.day.blocksUntitled')}
                  </div>
                  {/* One block out of the day, not the day: the label names the block it removes, so
                      a screen reader user hears which one before the press lands. */}
                  {onDelete ? (
                    <button
                      type="button"
                      className="-my-1 shrink-0 rounded p-1 text-tertiary hover:text-status-danger-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                      aria-label={t('planner.day.blocksDeleteLabel', {
                        label: block.label?.trim()
                          ? block.label
                          : t('planner.day.blocksUntitled'),
                      })}
                      disabled={deletingId === block.id}
                      onClick={() => onDelete(block)}
                    >
                      <Trash2 aria-hidden className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {calendarFailed ? (
        <p className="mt-2 text-xs text-secondary" role="status">
          {t('planner.day.conflictDegraded')}
        </p>
      ) : null}
    </section>
  )
}
