/**
 * Exam countdown and syllabus coverage pace (spec 19/03 PLN-120, PLN-121).
 *
 * AS-BUILT: `exam-prep` plans reviews day by day and `planner` places blocks, but
 * neither answers "can I finish the syllabus by the exam at my own study days?".
 * This module does, as pure functions over day keys (YYYY-MM-DD in the learner's
 * zone) so it needs no clock or database and matches on every device. Pace needs
 * no day-by-day plan, so a far-away exam still gets a pace line (PLN-121 rule 7).
 */

const DAY_MS = 86_400_000

function keyMs(key: string): number {
  return Date.parse(`${key}T00:00:00Z`)
}
function addKey(key: string, n: number): string {
  return new Date(keyMs(key) + n * DAY_MS).toISOString().slice(0, 10)
}
function weekday(key: string): number {
  return new Date(keyMs(key)).getUTCDay()
}

// ─── Countdown (PLN-120) ────────────────────────────────────────────────────

export type CountdownLabel =
  { kind: 'days'; days: number } | { kind: 'today' } | { kind: 'past'; daysAgo: number }

/**
 * The countdown shows whole days until the exam day, switching to one word on
 * the day itself (rule 8). Compared by day key, never by UTC midnight (rule 2).
 */
export function countdownLabel(examDay: string, today: string): CountdownLabel {
  const diff = Math.round((keyMs(examDay) - keyMs(today)) / DAY_MS)
  if (diff > 0) return { kind: 'days', days: diff }
  if (diff === 0) return { kind: 'today' }
  return { kind: 'past', daysAgo: -diff }
}

/** An exam stops driving planning on the day after it (rule 2). */
export function examDrivesPlanning(examDay: string, today: string): boolean {
  return today <= examDay
}

export interface ExamRow {
  id: number
  courseId: number | null
  /** ISO date, no time of day (rule 1). */
  date: string
}

/**
 * The exam the planner weights for a course: the nearest one that still drives
 * planning (rule 3). Two exams for one course stay two rows. A course-less exam
 * never wins a course lookup (it has no course weight, rule 5).
 */
export function nearestExamForCourse(
  exams: readonly ExamRow[],
  courseId: number,
  today: string,
): ExamRow | null {
  const live = exams
    .filter((e) => e.courseId === courseId && examDrivesPlanning(e.date, today))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id))
  return live[0] ?? null
}

// ─── Study days ─────────────────────────────────────────────────────────────

/** Bit i set = JS weekday i (0 Sunday) is a rest day. */
export type RestMask = number

/** Study days from `today` through the day BEFORE the exam, skipping rest weekdays and listed days off. */
export function studyDaysLeft(
  today: string,
  examDay: string,
  restWeekdays: RestMask,
  daysOff: ReadonlySet<string> = new Set(),
): string[] {
  const out: string[] = []
  const last = addKey(examDay, -1)
  for (let d = today; d <= last; d = addKey(d, 1)) {
    if ((restWeekdays >> weekday(d)) & 1) continue
    if (daysOff.has(d)) continue
    out.push(d)
    if (out.length > 4000) break // a plan this long is not a plan; bound the loop
  }
  return out
}

// ─── Pace (PLN-121) ─────────────────────────────────────────────────────────

export interface LessonRow {
  estMinutes: number | null
  completedAt: string | null
}

export function medianOf(values: readonly number[]): number | null {
  if (values.length === 0) return null
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2)
}

export interface Remaining {
  minutes: number
  lessons: number
  /** How many lessons used the course median because they had no estimate (rule 4). */
  estimated: number
}

/** Remaining work: minutes of lessons not completed, with the course median for unestimated ones (rules 1, 4). */
export function remainingWork(lessons: readonly LessonRow[]): Remaining {
  const known = lessons
    .filter((l) => l.estMinutes != null && l.estMinutes > 0)
    .map((l) => l.estMinutes!)
  const median = medianOf(known)
  let minutes = 0
  let count = 0
  let estimated = 0
  for (const l of lessons) {
    if (l.completedAt) continue
    count++
    if (l.estMinutes != null && l.estMinutes > 0) minutes += l.estMinutes
    else if (median != null) {
      minutes += median
      estimated++
    }
  }
  return { minutes, lessons: count, estimated }
}

export type PaceResult =
  /** Every lesson is done: only review remains (rule 6). No pace is shown. */
  | { kind: 'review-only' }
  /** No study days left before the exam. */
  | { kind: 'no-days'; remainingMinutes: number }
  | {
      kind: 'pace'
      remainingMinutes: number
      studyDays: number
      /** Minutes per study day needed to finish. */
      perDayMinutes: number
      /** Minutes per study day above capacity, 0 when it fits (rule 3). */
      deficitPerDay: number
      /** Percent over capacity, 0 when it fits. */
      percentOver: number
      estimatedLessons: number
    }

export interface PaceInput {
  lessons: readonly LessonRow[]
  today: string
  examDay: string
  restWeekdays: RestMask
  daysOff?: ReadonlySet<string>
  /** Minutes the learner can study on a study day. */
  capacityPerDay: number
}

/** Syllabus coverage pace against the exam date. */
export function coveragePace(input: PaceInput): PaceResult {
  const rem = remainingWork(input.lessons)
  if (rem.lessons === 0) return { kind: 'review-only' }
  const days = studyDaysLeft(input.today, input.examDay, input.restWeekdays, input.daysOff)
  if (days.length === 0) return { kind: 'no-days', remainingMinutes: rem.minutes }
  const perDay = Math.ceil(rem.minutes / days.length)
  const cap = Math.max(0, input.capacityPerDay)
  const deficit = Math.max(0, perDay - cap)
  const percent = cap > 0 ? Math.round((deficit / cap) * 100) : deficit > 0 ? 100 : 0
  return {
    kind: 'pace',
    remainingMinutes: rem.minutes,
    studyDays: days.length,
    perDayMinutes: perDay,
    deficitPerDay: deficit,
    percentOver: percent,
    estimatedLessons: rem.estimated,
  }
}

/** One plain line for the pace (no promises). */
export function paceLine(p: PaceResult): string {
  if (p.kind === 'review-only') return 'All lessons are done. Only review remains.'
  if (p.kind === 'no-days')
    return `${p.remainingMinutes} min of lessons left and no study days before the exam.`
  const est =
    p.estimatedLessons > 0
      ? ` (${p.estimatedLessons} lesson${p.estimatedLessons === 1 ? '' : 's'} estimated from the course median)`
      : ''
  const base = `${p.perDayMinutes} min per study day over ${p.studyDays} study days${est}.`
  return p.deficitPerDay > 0
    ? `${base} That is ${p.deficitPerDay} min per day (${p.percentOver}%) over your capacity.`
    : `${base} That fits your capacity.`
}

/** Keep the last pace to show movement (rule 5). Returns the change in per-day minutes, or null when not comparable. */
export function paceMovement(prev: PaceResult | null, next: PaceResult): number | null {
  if (!prev || prev.kind !== 'pace' || next.kind !== 'pace') return null
  return next.perDayMinutes - prev.perDayMinutes
}
