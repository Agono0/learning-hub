/**
 * PLN-111 — the overcommitted day dialog. Pure: the caller passes the day's real capacity and the
 * minutes a task needs, and gets the four choices, each with the reason it exists.
 *
 * The rules, from spec 19.2:
 *  - The next day with room is searched up to 31 days ahead. That limit is our decision, and the
 *    dialog says so instead of searching forever (rule 1).
 *  - Deferring moves the task to tomorrow and gives it no block (rule 2).
 *  - Scheduling anyway keeps the block and marks it as outside study hours (rule 3).
 *  - Nothing here changes a task on its own: the caller applies the choice the learner made, so the
 *    decision is never made silently (rule 4).
 */

import type { DayCapacity } from './place'

export const OVERCOMMIT_ACTIONS = ['schedule-anyway', 'next-day', 'defer', 'cancel'] as const
export type OvercommitAction = (typeof OVERCOMMIT_ACTIONS)[number]

/** How far ahead the next-day search looks. A decision, not a property of the calendar. */
export const OVERCOMMIT_HORIZON_DAYS = 31

/** Free minutes a day can still hold, busy time and the earliest usable minute removed. */
export function freeMinutesOf(day: DayCapacity): number {
  const start = Math.max(day.startMinute, day.notBeforeMinute ?? day.startMinute)
  if (day.endMinute <= start) return 0
  let free = day.endMinute - start
  for (const busy of day.busy ?? []) {
    const from = Math.max(busy.startMinute, start)
    const to = Math.min(busy.endMinute, day.endMinute)
    if (to > from) free -= to - from
  }
  return Math.max(0, free)
}

export interface OvercommitInput {
  /** The day the task does not fit into. */
  today: DayCapacity
  /** Minutes the task needs. */
  minutes: number
  /** The days after today the planner may search, in order. */
  upcoming: readonly DayCapacity[]
  /** Farthest day the search may reach. Default 31. */
  horizonDays?: number
}

export interface NextDayRoom {
  /** The first later day with room, or null when none has. */
  date: string | null
  /** How many later days were looked at. */
  searchedDays: number
  /** True when the search stopped because it reached the limit rather than the end of the list. */
  hitHorizon: boolean
  /** The sentence the dialog shows for this part. */
  message: string
}

export interface OvercommitDialog {
  /** True when today cannot hold the task: this is the only case that opens the dialog. */
  overcommitted: boolean
  needMinutes: number
  /** Free minutes left today. */
  freeMinutes: number
  /** Why the dialog is open, in one sentence the screen can show as it stands. */
  reason: string
  actions: readonly OvercommitAction[]
  nextDay: NextDayRoom
}

export interface OvercommitChoice {
  action: OvercommitAction
  /** The day the block lands on, or null when this choice places no block. */
  date: string | null
  /** Rule 3: the block is outside study hours and must be shown as such. */
  outsideHours: boolean
  /** True when the choice leaves no block for the task. */
  clearsBlock: boolean
  /** True when the task itself is untouched (defer and cancel both keep it). */
  keepsTask: boolean
  /** The sentence the dialog shows for this choice. */
  message: string
}

const dayNumber = (key: string): number =>
  Math.floor(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / 86_400_000)

const dayKey = (n: number): string => new Date(n * 86_400_000).toISOString().slice(0, 10)

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

/** The first later day with room, stopping at the horizon (rule 1). */
export function findNextDayWithRoom(input: OvercommitInput): NextDayRoom {
  const horizon = Math.max(1, Math.floor(input.horizonDays ?? OVERCOMMIT_HORIZON_DAYS))
  const days = [...input.upcoming].sort((a, b) => a.date.localeCompare(b.date))
  let searched = 0
  for (const day of days) {
    if (searched >= horizon) break
    searched += 1
    if (freeMinutesOf(day) >= input.minutes)
      return {
        date: day.date,
        searchedDays: searched,
        hitHorizon: false,
        message: `The next day with ${plural(input.minutes, 'minute', 'minutes')} free is ${day.date}.`,
      }
  }
  const hitHorizon = days.length >= horizon
  return {
    date: null,
    searchedDays: searched,
    hitHorizon,
    message: hitHorizon
      ? `No day in the next ${plural(horizon, 'day', 'days')} has ${plural(input.minutes, 'minute', 'minutes')} free.`
      : `Checked the next ${plural(searched, 'day', 'days')} after today: none has ${plural(input.minutes, 'minute', 'minutes')} free.`,
  }
}

/** The dialog for one task that does not fit today. It never picks a choice itself (rule 4). */
export function overcommitDialog(input: OvercommitInput): OvercommitDialog {
  const free = freeMinutesOf(input.today)
  const need = Math.max(0, Math.floor(input.minutes))
  const short = Math.max(0, need - free)
  return {
    overcommitted: free < need,
    needMinutes: need,
    freeMinutes: free,
    reason: `This task needs ${plural(need, 'minute', 'minutes')} and ${input.today.date} has ${plural(free, 'minute', 'minutes')} free, so it is ${plural(short, 'minute', 'minutes')} over.`,
    actions: OVERCOMMIT_ACTIONS,
    nextDay: findNextDayWithRoom(input),
  }
}

/**
 * What one action does, as data. The caller applies it, so a dialog that is dismissed changes
 * nothing and cancel leaves the task exactly as it was.
 */
export function overcommitChoice(
  action: OvercommitAction,
  input: OvercommitInput,
): OvercommitChoice {
  const tomorrow = dayKey(dayNumber(input.today.date) + 1)
  switch (action) {
    case 'schedule-anyway':
      return {
        action,
        date: input.today.date,
        outsideHours: true,
        clearsBlock: false,
        keepsTask: true,
        message: `The block stays on ${input.today.date} and is marked as outside your study hours.`,
      }
    case 'next-day': {
      const room = findNextDayWithRoom(input)
      return {
        action,
        date: room.date,
        outsideHours: false,
        clearsBlock: room.date === null,
        keepsTask: true,
        message: room.date === null ? room.message : `The block moves to ${room.date}.`,
      }
    }
    case 'defer':
      return {
        action,
        date: tomorrow,
        outsideHours: false,
        clearsBlock: true,
        keepsTask: true,
        message: `The task moves to ${tomorrow} with no block.`,
      }
    case 'cancel':
      return {
        action,
        date: null,
        outsideHours: false,
        clearsBlock: true,
        keepsTask: true,
        message: 'The task stays as it is and no block is placed.',
      }
  }
}
