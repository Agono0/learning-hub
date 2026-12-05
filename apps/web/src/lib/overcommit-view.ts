/**
 * PLN-111 — the overcommitted day dialog's view model (spec 19.2).
 *
 * The rules and the four choices are pure in `@learning-hub/core` (`overcommit.ts`). This module
 * only turns them into what the planner board shows: one column's remaining room, the sentence that
 * says why the dialog opened, and the four buttons with the line each one would produce. Keeping it
 * here (and not inside the component) is what makes the dialog testable without a DOM.
 */
import {
  overcommitChoice,
  overcommitDialog,
  type OvercommitAction,
  type OvercommitDialog as OvercommitDialogData,
  type OvercommitInput,
} from '@learning-hub/core/planner/overcommit'
import type { type DayCapacity } from '@learning-hub/core/planner/place'

/** The part of a planner day column this dialog needs. */
export interface PlannerColumn {
  day: string
  estimatedMs: number
}

/** `Wed`-style weekday index for a day key, 0 = Sunday (CAL-001 week start is not involved). */
export function weekdayOf(day: string): number {
  return new Date(`${day}T12:00:00.000Z`).getUTCDay()
}

/** Minutes a task needs. No estimate reads as zero, so the dialog never opens on a guess. */
export function taskMinutes(estimateMs: number | null | undefined): number {
  if (estimateMs === null || estimateMs === undefined || estimateMs <= 0) return 0
  return Math.ceil(estimateMs / 60_000)
}

/**
 * A board column as the capacity the planner sees: the whole day up to the capacity setting is
 * available, and the work already planned into it is busy time. That is the same reading the
 * column's capacity badge uses, so the dialog and the badge cannot disagree.
 */
export function dayCapacity(column: PlannerColumn, capacityMinutes: number): DayCapacity {
  const used = Math.min(capacityMinutes, Math.max(0, Math.ceil(column.estimatedMs / 60_000)))
  return {
    date: column.day,
    weekday: weekdayOf(column.day),
    startMinute: 0,
    endMinute: capacityMinutes,
    busy: used > 0 ? [{ startMinute: 0, endMinute: used }] : [],
  }
}

/** The dialog input for dropping `minutes` of work onto `target` (the days after it are searched). */
export function overcommitInputFor(
  target: PlannerColumn,
  columns: readonly PlannerColumn[],
  capacityMinutes: number,
  minutes: number,
): OvercommitInput {
  const later = columns.filter((c) => c.day > target.day).sort((a, b) => a.day.localeCompare(b.day))
  return {
    today: dayCapacity(target, capacityMinutes),
    minutes,
    upcoming: later.map((c) => dayCapacity(c, capacityMinutes)),
  }
}

export interface OvercommitViewAction {
  action: OvercommitAction
  label: string
  /** The line this choice would produce, so the learner reads the outcome before choosing. */
  message: string
  /** False when the choice cannot be applied (no later day has room). */
  enabled: boolean
  testId: string
}

export interface OvercommitView {
  /** True only when the day cannot hold the task: nothing else opens the dialog (rule 4). */
  open: boolean
  title: string
  reason: string
  /** The next-day search result, including the 31-day limit when it stopped there (rule 1). */
  nextDayLine: string
  actions: OvercommitViewAction[]
}

const LABELS: Record<OvercommitAction, string> = {
  'schedule-anyway': 'Schedule anyway',
  'next-day': 'Move to the next day with room',
  defer: 'Defer to tomorrow',
  cancel: 'Cancel',
}

/** The dialog for one task. Pure: it never applies a choice. */
export function overcommitView(input: OvercommitInput, taskTitle: string): OvercommitView {
  const dialog: OvercommitDialogData = overcommitDialog(input)
  return {
    open: dialog.overcommitted,
    title: `“${taskTitle}” does not fit this day`,
    reason: dialog.reason,
    nextDayLine: dialog.nextDay.message,
    actions: dialog.actions.map((action) => {
      const choice = overcommitChoice(action, input)
      return {
        action,
        label: LABELS[action],
        message: choice.message,
        enabled: action === 'next-day' ? choice.date !== null : true,
        testId: `overcommit-${action}`,
      }
    }),
  }
}

/** The day a chosen action puts the block on, or null when it places none. */
export function chosenDay(action: OvercommitAction, input: OvercommitInput): string | null {
  return overcommitChoice(action, input).date
}
