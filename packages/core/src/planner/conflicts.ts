/**
 * Calendar conflicts for the plan (spec 08.05, AMB-505).
 *
 * The plan reads busy times from the learner's connected calendars, flags blocks that land on them,
 * and moves those blocks to the next slot that fits. It never writes to a calendar: there is no
 * create, edit or delete call in this module or its route, and rule 4 says there never will be. The
 * plan is a separate document that happens to know when the learner is busy.
 *
 * Three invariants the tests hold:
 * - Only free/busy information is used. An event title is carried only for a calendar the learner
 *   marked visible, and dropped otherwise (rule 1).
 * - A conflict is an overlap of more than five minutes. A shorter touch is not a conflict (rule 2).
 * - Recurring events are read as occurrences for the day being planned, not as rules (rule 7).
 */

/** Overlap in minutes above which a block counts as conflicting (rule 2). */
export const MIN_CONFLICT_MINUTES = 5

/** One event as the calendar integration hands it over. Times are minutes from midnight. */
export interface CalendarEvent {
  id: string
  calendarId: string
  startMinute: number
  endMinute: number
  /** A weekly repeat on these weekdays (0 is Sunday). Absent means a one-off on `date`. */
  weekdays?: number[]
  /** The day of a one-off event, YYYY-MM-DD. */
  date?: string
  /** Only used when the calendar is visible; otherwise it is dropped (rule 1). */
  title?: string | null
  /** False for a calendar marked "free": it never conflicts. */
  busy?: boolean
  /** All-day events block the whole day only when they are busy (rule 6). */
  allDay?: boolean
}

/** A stretch of the day the learner is busy. */
export interface BusyPeriod {
  calendarId: string
  startMinute: number
  endMinute: number
  title: string | null
  allDay: boolean
}

/** 0 (Sunday) to 6 for a YYYY-MM-DD date, read in UTC so the answer does not depend on the box. */
export function planWeekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

/**
 * The busy periods of one day (rules 1, 6 and 7). A weekly event is expanded into the occurrence that
 * falls on this weekday; an all-day busy event covers the whole day; a calendar the learner hid keeps
 * its busy times but loses its titles.
 */
export function busyForDay(
  events: readonly CalendarEvent[],
  date: string,
  visibleCalendars: readonly string[] = [],
): BusyPeriod[] {
  const weekday = planWeekdayOf(date)
  const visible = new Set(visibleCalendars)
  const periods: BusyPeriod[] = []

  for (const event of events) {
    if (event.busy === false) continue
    const repeatsToday = event.weekdays?.includes(weekday) ?? false
    const oneOffToday = !event.weekdays && event.date === date
    if (!repeatsToday && !oneOffToday) continue

    if (event.allDay) {
      periods.push({
        calendarId: event.calendarId,
        startMinute: 0,
        endMinute: 24 * 60,
        title: visible.has(event.calendarId) ? (event.title ?? null) : null,
        allDay: true,
      })
      continue
    }

    periods.push({
      calendarId: event.calendarId,
      startMinute: Math.max(0, Math.min(24 * 60, event.startMinute)),
      endMinute: Math.max(0, Math.min(24 * 60, event.endMinute)),
      title: visible.has(event.calendarId) ? (event.title ?? null) : null,
      allDay: false,
    })
  }

  return periods.sort(
    (a, b) => a.startMinute - b.startMinute || a.calendarId.localeCompare(b.calendarId),
  )
}

/** One block the plan wants to place. */
export interface PlannerBlock {
  id: string
  startMinute: number
  endMinute: number
}

export interface Conflict {
  blockId: string
  busy: BusyPeriod
  overlapMinutes: number
}

function overlapMinutes(
  a: { startMinute: number; endMinute: number },
  b: { startMinute: number; endMinute: number },
): number {
  return Math.max(0, Math.min(a.endMinute, b.endMinute) - Math.max(a.startMinute, b.startMinute))
}

/**
 * Blocks that land on busy time (rule 2). The overlap has to be strictly more than
 * MIN_CONFLICT_MINUTES: a block that ends exactly as a meeting starts, or touches it for five
 * minutes, is left alone. Each block reports its worst overlap once, so one long meeting cannot
 * appear three times for the same block.
 */
export function detectPlanConflicts(
  blocks: readonly PlannerBlock[],
  busy: readonly BusyPeriod[],
  minOverlap: number = MIN_CONFLICT_MINUTES,
): Conflict[] {
  const conflicts: Conflict[] = []
  for (const block of blocks) {
    let worst: Conflict | null = null
    for (const period of busy) {
      const overlap = overlapMinutes(block, period)
      if (overlap <= minOverlap) continue
      if (!worst || overlap > worst.overlapMinutes) {
        worst = { blockId: block.id, busy: period, overlapMinutes: overlap }
      }
    }
    if (worst) conflicts.push(worst)
  }
  return conflicts.sort((a, b) => a.blockId.localeCompare(b.blockId))
}

export interface SlotOptions {
  dayStartMinute?: number
  dayEndMinute?: number
  /** Step the search takes through the day, in minutes. Five keeps blocks on tidy starts. */
  stepMinutes?: number
}

/**
 * The first free slot that fits a block, at or after its planned start (rule 3). Returns null when the
 * rest of the day cannot hold it, and the caller lists it as unresolved rather than dropping it.
 */
export function nextFreeSlot(
  block: PlannerBlock,
  busy: readonly BusyPeriod[],
  options: SlotOptions = {},
): { startMinute: number; endMinute: number } | null {
  const dayStart = options.dayStartMinute ?? 0
  const dayEnd = options.dayEndMinute ?? 24 * 60
  const step = Math.max(1, options.stepMinutes ?? 5)
  const length = Math.max(1, block.endMinute - block.startMinute)

  for (let start = Math.max(dayStart, block.startMinute); start + length <= dayEnd; start += step) {
    const candidate = { startMinute: start, endMinute: start + length }
    const blocked = busy.some((period) => overlapMinutes(candidate, period) > 0)
    if (!blocked) return candidate
  }
  return null
}

export interface ResolveResult {
  /** Every block with its final minutes: unchanged when there was no conflict. */
  placements: PlannerBlock[]
  /** Blocks that moved, with where they were and where they went, for the conflict banner (rule 3). */
  moved: { id: string; fromStartMinute: number; toStartMinute: number; overlapMinutes: number }[]
  /** Blocks the rest of the day could not hold. They stay where they were and are named. */
  unresolved: string[]
}

/**
 * Move conflicting blocks to the next slot that fits, in start order, so a moved block never lands on
 * one that was already placed (rule 3). Nothing is deleted: a block that cannot be moved stays where
 * it was and comes back in `unresolved`.
 */
export function resolveConflicts(
  blocks: readonly PlannerBlock[],
  busy: readonly BusyPeriod[],
  options: SlotOptions = {},
): ResolveResult {
  const ordered = [...blocks].sort(
    (a, b) => a.startMinute - b.startMinute || a.id.localeCompare(b.id),
  )
  const conflicts = new Map(detectPlanConflicts(ordered, busy).map((c) => [c.blockId, c]))
  const taken: BusyPeriod[] = [...busy]
  const placements: PlannerBlock[] = []
  const moved: ResolveResult['moved'] = []
  const unresolved: string[] = []

  for (const block of ordered) {
    const conflict = conflicts.get(block.id)
    if (!conflict) {
      placements.push(block)
      taken.push({
        calendarId: 'plan',
        startMinute: block.startMinute,
        endMinute: block.endMinute,
        title: null,
        allDay: false,
      })
      continue
    }
    const slot = nextFreeSlot(block, taken, options)
    if (!slot) {
      placements.push(block)
      unresolved.push(block.id)
      continue
    }
    placements.push({ id: block.id, startMinute: slot.startMinute, endMinute: slot.endMinute })
    taken.push({
      calendarId: 'plan',
      startMinute: slot.startMinute,
      endMinute: slot.endMinute,
      title: null,
      allDay: false,
    })
    moved.push({
      id: block.id,
      fromStartMinute: block.startMinute,
      toStartMinute: slot.startMinute,
      overlapMinutes: conflict.overlapMinutes,
    })
  }

  return { placements, moved, unresolved }
}

/**
 * What the page shows when the calendar could not be read (rule 5): the plan itself, unchanged, and a
 * banner saying the busy times are missing. A failed read never blocks the plan.
 */
export function degradedPlan(blocks: readonly PlannerBlock[]): {
  placements: PlannerBlock[]
  banner: 'calendar-unavailable'
} {
  return { placements: [...blocks], banner: 'calendar-unavailable' }
}

/**
 * The one busy source the app actually has (AMB-505): the academic calendar a person entered
 * themselves, whose periods are terms, breaks and exam windows (ARE-081). A period that covers a day
 * in the asked range becomes an all-day busy day for that date, with the period's own name as its
 * title, because the learner typed it and can see it.
 *
 * Read-only by construction: it takes periods and returns periods, and nothing in this module can
 * reach a calendar to write to it (rule 4).
 */
export interface AcademicPeriodLike {
  calendarId: number | string
  name: string
  /** First day, inclusive, YYYY-MM-DD. */
  startDate: string
  /** Last day, inclusive. */
  endDate: string
}

export interface DatedBusyPeriod extends BusyPeriod {
  date: string
}

/** A range is clamped to the asked days and to a year, so a bad input cannot expand without end. */
export function busyFromAcademicPeriods(
  periods: readonly AcademicPeriodLike[],
  from: string,
  to: string,
): DatedBusyPeriod[] {
  const out: DatedBusyPeriod[] = []
  for (const period of periods) {
    if (period.endDate < from || period.startDate > to) continue
    let day = period.startDate < from ? from : period.startDate
    const last = period.endDate > to ? to : period.endDate
    for (let i = 0; i < 366 && day <= last; i += 1) {
      out.push({
        calendarId: `academic:${period.calendarId}`,
        startMinute: 0,
        endMinute: 24 * 60,
        title: period.name,
        allDay: true,
        date: day,
      })
      day = nextDay(day)
    }
  }
  return out.sort(
    (a, b) => a.date.localeCompare(b.date) || a.calendarId.localeCompare(b.calendarId),
  )
}

/** YYYY-MM-DD plus one day, in UTC so a month end cannot skip a day. */
function nextDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10)
}
