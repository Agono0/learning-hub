/**
 * Skips, pauses and missed days (AMB-304).
 *
 * A skip is one scheduled day the user set aside on purpose: the streak stays
 * intact and a habit may use at most two skips per thirty days. A pause covers a
 * range, sends no reminders and resumes on the end date inclusive. A missed day
 * is any scheduled day that is neither done, repaired, skipped nor paused, and
 * the calendar marks each of the four with its own shape or letter, never colour
 * alone.
 */

export const SKIP_LIMIT = { perHabit: 2, windowDays: 30 } as const
export const SKIP_AFTER_WINDOW_MS = 24 * 60 * 60 * 1_000

export type DayMark = 'done' | 'repaired' | 'skipped' | 'missed' | 'paused' | 'not-scheduled'

/** The four marks plus paused days, each with a non colour cue (rule 4). */
export const DAY_MARKS: Record<DayMark, { letter: string; shape: string }> = {
  done: { letter: 'D', shape: 'circle' },
  repaired: { letter: 'R', shape: 'ring' },
  skipped: { letter: 'S', shape: 'dash' },
  missed: { letter: 'M', shape: 'cross' },
  paused: { letter: 'P', shape: 'shade' },
  'not-scheduled': { letter: '·', shape: 'dot' },
}

/** The mark for one day, given everything that applies to it. */
export function dayMark(opts: {
  scheduled: boolean
  paused: boolean
  state?: 'done' | 'repaired' | 'skipped'
}): DayMark {
  if (opts.paused) return 'paused'
  if (!opts.scheduled) return 'not-scheduled'
  if (opts.state) return opts.state
  return 'missed'
}

/** Skips used inside the trailing window (rule 1). */
export function skipsInWindow(skipDates: readonly string[], nowMs: number): number {
  const windowMs = SKIP_LIMIT.windowDays * 24 * 60 * 60 * 1_000
  return skipDates.filter((date) => nowMs - Date.parse(`${date}T00:00:00Z`) <= windowMs).length
}

/** Whether another skip may be taken now (rule 1). */
export function canSkip(opts: { skipDates: readonly string[]; nowMs: number }): {
  allowed: boolean
  remaining: number
} {
  const used = skipsInWindow(opts.skipDates, opts.nowMs)
  const remaining = Math.max(0, SKIP_LIMIT.perHabit - used)
  return { allowed: remaining > 0, remaining }
}

/** A pause covers both ends of the range and silences reminders (rule 2). */
export function pauseCovers(pause: { from: string; to: string } | null, date: string): boolean {
  if (pause === null) return false
  return date >= pause.from && date <= pause.to
}

/** Skipping a day that already ended is allowed only in the uncheck window (rule 5). */
export function canSkipPastDay(opts: { dayEndedAtMs: number; nowMs: number }): boolean {
  return opts.nowMs - opts.dayEndedAtMs <= SKIP_AFTER_WINDOW_MS
}

/** Statistics keep skips, pauses and misses apart (rule 6). */
export function stateCounts(marks: readonly DayMark[]): {
  done: number
  repaired: number
  skipped: number
  missed: number
  paused: number
} {
  const counts = { done: 0, repaired: 0, skipped: 0, missed: 0, paused: 0 }
  for (const mark of marks) {
    if (mark in counts) counts[mark as keyof typeof counts] += 1
  }
  return counts
}
