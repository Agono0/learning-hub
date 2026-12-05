/**
 * Syllabus coverage pace against the exam date (PLN-121). Pure: the caller passes lessons,
 * the exam day key, today's day key and the weekly template. No clock, no storage.
 */

export interface PaceLesson {
  estMinutes: number | null
  completed: boolean
}

export interface PaceInput {
  lessons: PaceLesson[]
  /** Local day key, YYYY-MM-DD. */
  today: string
  examDate: string
  /** 0 (Sunday) to 6, or null for no rest day. */
  restDay: number | null
  /** Weekly study minutes the learner set. Capacity per study day derives from it. */
  weeklyMinutes: number
  /** Pace from the previous read, to show movement (rule 5). */
  previousMinutesPerDay?: number | null
}

export type PaceState = 'on-pace' | 'behind' | 'no-time' | 'review-only' | 'past'

export interface PaceResult {
  state: PaceState
  remainingMinutes: number
  remainingLessons: number
  /** Lessons counted with the course median because they have no estimate (rule 4). */
  estimatedLessons: number
  /** Median used for them, in minutes. 0 when no lesson has an estimate. */
  medianMinutes: number
  /** Study days from today up to the day before the exam, rest day skipped (rule 2). */
  studyDaysLeft: number
  minutesPerDay: number
  capacityPerDay: number
  /** Minutes per study day above capacity, 0 when on pace. */
  deficitPerDay: number
  /** Percent over capacity, rounded, 0 when on pace. */
  overPercent: number
  /** minutesPerDay now minus the previous read; null without a previous read. */
  change: number | null
}

/** Fallback minutes for a lesson when no lesson in the course has an estimate. */
export const DEFAULT_LESSON_MINUTES = 30

function dayNumber(key: string): number {
  return Math.floor(
    Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / 86_400_000,
  )
}

function weekday(dayNum: number): number {
  return (((dayNum + 4) % 7) + 7) % 7 // 1970-01-01 was a Thursday
}

export function medianOf(values: number[]): number {
  if (!values.length) return 0
  const s = [...values].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2)
}

/** Study days in [today, exam): the exam day itself is not a study day. */
export function studyDaysBetween(today: string, examDate: string, restDay: number | null): number {
  let n = 0
  for (let d = dayNumber(today); d < dayNumber(examDate); d++) {
    if (restDay === null || weekday(d) !== restDay) n += 1
  }
  return n
}

export function computePace(input: PaceInput): PaceResult {
  const open = input.lessons.filter((l) => !l.completed)
  const known = input.lessons
    .map((l) => l.estMinutes)
    .filter((m): m is number => typeof m === 'number' && m > 0)
  const median = medianOf(known)
  const fallback = median || DEFAULT_LESSON_MINUTES
  let remaining = 0
  let estimated = 0
  for (const l of open) {
    if (typeof l.estMinutes === 'number' && l.estMinutes > 0) remaining += l.estMinutes
    else {
      remaining += fallback
      estimated += 1
    }
  }
  const studyDays = studyDaysBetween(input.today, input.examDate, input.restDay)
  const perWeekDays = input.restDay === null ? 7 : 6
  const capacity = Math.round(input.weeklyMinutes / perWeekDays)
  const base = {
    remainingMinutes: remaining,
    remainingLessons: open.length,
    estimatedLessons: estimated,
    medianMinutes: median,
    studyDaysLeft: studyDays,
    capacityPerDay: capacity,
    deficitPerDay: 0,
    overPercent: 0,
    minutesPerDay: 0,
    change: null as number | null,
  }
  if (dayNumber(input.examDate) < dayNumber(input.today)) return { ...base, state: 'past' }
  if (open.length === 0) return { ...base, state: 'review-only' }
  if (studyDays === 0) return { ...base, state: 'no-time' }
  const perDay = Math.ceil(remaining / studyDays)
  const prev = input.previousMinutesPerDay
  const change = typeof prev === 'number' ? perDay - prev : null
  if (perDay <= capacity) return { ...base, state: 'on-pace', minutesPerDay: perDay, change }
  return {
    ...base,
    state: 'behind',
    minutesPerDay: perDay,
    deficitPerDay: perDay - capacity,
    overPercent: capacity > 0 ? Math.round(((perDay - capacity) / capacity) * 100) : 100,
    change,
  }
}
