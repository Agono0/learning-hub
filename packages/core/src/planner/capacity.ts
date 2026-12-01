/**
 * PLN-126 — study capacity and per-day ceilings.
 *
 * One place states how much the learner can do in a day, so two screens never promise different
 * amounts: study hours per weekday, and the exam-prep reviews-per-day ceiling, which is a separate
 * budget because review time and lesson time are different (rule 3).
 *
 * Minutes are wall-clock minutes of the learner's own day, counted from local midnight. Nothing
 * here converts a time through an offset, so a daylight-saving change never moves a study hour
 * (rule 2). A weekday may have no capacity at all: it yields no placement and the summary names it
 * (rule 6). Capacity is data, never an edit to existing blocks (rule 5).
 */

/** Study hours of one weekday, in minutes from local midnight. */
export interface StudyWindow {
  startMinute: number
  endMinute: number
}

/** A weekday with study hours, or null for a day the learner does not study. */
export type WeekdayCapacity = StudyWindow | null

/** The learner's capacity: seven weekdays, Sunday first, plus the review ceiling. */
export interface StudyCapacity {
  hours: WeekdayCapacity[]
  reviewCeiling: number
}

export const CAPACITY_DAYS = 7
export const DAY_MINUTES = 24 * 60
/** The default study hours are a product decision, stated as such in the capacity panel. */
export const DEFAULT_STUDY_WINDOW: StudyWindow = { startMinute: 9 * 60, endMinute: 21 * 60 }
export const DEFAULT_REVIEW_CEILING = 30
export const MAX_REVIEW_CEILING = 500

export const DEFAULT_STUDY_CAPACITY: StudyCapacity = {
  hours: Array.from({ length: CAPACITY_DAYS }, () => ({ ...DEFAULT_STUDY_WINDOW })),
  reviewCeiling: DEFAULT_REVIEW_CEILING,
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** Minutes of study this weekday holds; 0 when the day has no capacity. */
export function capacityMinutes(window: WeekdayCapacity): number {
  if (!window) return 0
  return Math.max(0, window.endMinute - window.startMinute)
}

/** Minutes across a whole week. */
export function weeklyCapacityMinutes(capacity: StudyCapacity): number {
  return capacity.hours.reduce((sum, day) => sum + capacityMinutes(day), 0)
}

/** Weekdays with any capacity, Sunday first. */
export function availableWeekdays(capacity: StudyCapacity): number[] {
  return capacity.hours.flatMap((day, weekday) => (capacityMinutes(day) > 0 ? [weekday] : []))
}

/** Weekdays with no capacity, which produce no placement and are named in the summary. */
export function unavailableWeekdays(capacity: StudyCapacity): number[] {
  return capacity.hours.flatMap((day, weekday) => (capacityMinutes(day) > 0 ? [] : [weekday]))
}

/** The figures a capacity panel and the planner's one-line summary state. */
export interface CapacitySummary {
  availableDays: number
  minutesPerWeek: number
  /** Mean minutes over the days that have capacity; 0 when none do. */
  minutesPerDay: number
  reviewCeiling: number
  /** Weekday names with no capacity, in weekday order. */
  unavailableDays: string[]
}

export function capacitySummary(capacity: StudyCapacity): CapacitySummary {
  const available = availableWeekdays(capacity)
  const minutesPerWeek = weeklyCapacityMinutes(capacity)
  return {
    availableDays: available.length,
    minutesPerWeek,
    minutesPerDay: available.length ? Math.round(minutesPerWeek / available.length) : 0,
    reviewCeiling: capacity.reviewCeiling,
    unavailableDays: unavailableWeekdays(capacity).map((d) => WEEKDAY_NAMES[d]!),
  }
}

export type CapacityResult = { ok: true; capacity: StudyCapacity } | { ok: false; error: string }

/**
 * Validate a capacity a caller wants to store.
 *
 * A window must start and end inside the day and end after it starts; null means the day is off.
 * The review ceiling is a positive whole number of reviews. A capacity with no available day is
 * refused, because it would silently place nothing at all.
 */
export function normalizeCapacity(input: unknown): CapacityResult {
  if (!input || typeof input !== 'object') return { ok: false, error: 'capacity must be an object' }
  const raw = input as { hours?: unknown; reviewCeiling?: unknown }
  if (!Array.isArray(raw.hours) || raw.hours.length !== CAPACITY_DAYS) {
    return { ok: false, error: `hours must be an array of ${CAPACITY_DAYS} weekdays` }
  }
  const hours: WeekdayCapacity[] = []
  for (let weekday = 0; weekday < CAPACITY_DAYS; weekday++) {
    const day = raw.hours[weekday]
    if (day === null) {
      hours.push(null)
      continue
    }
    if (!day || typeof day !== 'object') {
      return { ok: false, error: `weekday ${weekday} must be a window or null` }
    }
    const { startMinute, endMinute } = day as Partial<StudyWindow>
    if (!Number.isInteger(startMinute) || !Number.isInteger(endMinute)) {
      return { ok: false, error: `weekday ${weekday} needs whole minutes` }
    }
    if (startMinute! < 0 || endMinute! > DAY_MINUTES) {
      return { ok: false, error: `weekday ${weekday} must stay inside the day` }
    }
    if (endMinute! <= startMinute!) {
      return { ok: false, error: `weekday ${weekday} must end after it starts` }
    }
    hours.push({ startMinute: startMinute!, endMinute: endMinute! })
  }
  if (!hours.some((day) => capacityMinutes(day) > 0)) {
    return { ok: false, error: 'at least one weekday needs study hours' }
  }
  const ceiling = raw.reviewCeiling
  if (
    !Number.isInteger(ceiling) ||
    (ceiling as number) < 1 ||
    (ceiling as number) > MAX_REVIEW_CEILING
  ) {
    return {
      ok: false,
      error: `reviewCeiling must be a whole number from 1 to ${MAX_REVIEW_CEILING}`,
    }
  }
  return { ok: true, capacity: { hours, reviewCeiling: ceiling as number } }
}
