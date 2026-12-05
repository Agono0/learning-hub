/**
 * Lighter and rest days by weekday (spec 10.84 LWD-001 to LWD-003).
 *
 * A deck carries a weekly pattern: each weekday is `normal`, `lighter` (half of the deck's daily
 * review limit) or `rest`. The pattern modifies the limits the deck already has. It is not a second
 * scheduler, so there is one answer to "how much today" and it comes from the deck's own cap.
 *
 * Nothing here reads a database or a clock. Callers pass day keys (`YYYY-MM-DD`) in the learner's
 * own calendar, so every rule is testable and gives the same answer on every device.
 *
 * Rules kept here:
 * - A lighter day halves the hard review limit, rounded up and never below one. The fraction is one
 *   stated choice, not a slider (LWD-001 rule 2).
 * - A rest day never blocks studying. It lifts the hard review limit, its goal target is zero, and
 *   it reads as met from the start. No new cards are targeted on a rest day. Due cards keep their
 *   dates, because the pattern changes pacing and never history (LWD-002 rules 1 to 3).
 * - With no daily limit set there is nothing to shrink. The marks are kept, and the targets say
 *   there is no number rather than inventing one (LWD-003, honesty rule).
 * - A pattern where all seven weekdays are rest is refused: there would be no day to study on.
 */
import { addDays, weekdayOf } from '../deck-options/index'

export const DAY_MARKS = ['normal', 'lighter', 'rest'] as const
export type DayMark = (typeof DAY_MARKS)[number]

/** One mark per JS weekday, index 0 is Sunday and index 6 is Saturday. */
export const WEEKDAY_COUNT = 7
export type WeeklyPattern = DayMark[]

/** LWD-001 rule 2: the one fraction a lighter day uses. */
export const LIGHTER_SHARE = 0.5

/** The window the change preview and the plan read show, in days. */
export const PREVIEW_DAYS = 14

export function defaultWeeklyPattern(): WeeklyPattern {
  return Array.from({ length: WEEKDAY_COUNT }, (): DayMark => 'normal')
}

export function isDayMark(value: unknown): value is DayMark {
  return typeof value === 'string' && (DAY_MARKS as readonly string[]).includes(value)
}

export type WeeklyPatternResult =
  { ok: true; pattern: WeeklyPattern } | { ok: false; error: string }

/**
 * Validate a stored or submitted pattern. `null` and `undefined` mean the default (all normal),
 * which is what a deck that never set a pattern has. Anything else must be seven marks.
 */
export function parseWeeklyPattern(raw: unknown): WeeklyPatternResult {
  if (raw === null || raw === undefined) return { ok: true, pattern: defaultWeeklyPattern() }
  if (!Array.isArray(raw) || raw.length !== WEEKDAY_COUNT) {
    return { ok: false, error: 'the pattern needs one mark for each of the seven weekdays' }
  }
  if (!raw.every(isDayMark)) {
    return { ok: false, error: 'each weekday must be normal, lighter or rest' }
  }
  const pattern = raw as DayMark[]
  if (pattern.every((mark) => mark === 'rest')) {
    return { ok: false, error: 'at least one weekday must stay normal or lighter' }
  }
  return { ok: true, pattern: [...pattern] }
}

export function patternIsDefault(pattern: WeeklyPattern): boolean {
  return pattern.every((mark) => mark === 'normal')
}

export function patternsEqual(a: WeeklyPattern, b: WeeklyPattern): boolean {
  return a.length === b.length && a.every((mark, i) => mark === b[i])
}

/** The mark of a JS weekday (0 Sunday .. 6 Saturday). Out-of-range input falls back to normal. */
export function markForWeekday(pattern: WeeklyPattern, weekday: number): DayMark {
  const index = ((Math.trunc(weekday) % WEEKDAY_COUNT) + WEEKDAY_COUNT) % WEEKDAY_COUNT
  return pattern[index] ?? 'normal'
}

/** The mark of a learner day key. The weekday is read from the key itself, never from the clock. */
export function markForDay(pattern: WeeklyPattern, dayKey: string): DayMark {
  return markForWeekday(pattern, weekdayOf(dayKey))
}

/** The lighter limit for a cap: half, rounded up, never below one. */
export function lighterCap(cap: number): number {
  return Math.max(1, Math.ceil(cap * LIGHTER_SHARE))
}

/**
 * The hard review limit a mark leaves for the day. `null` means no limit applies. A rest day lifts
 * the limit on purpose, because a rest day that stops reviews is a lock, and rest is permission.
 */
export function reviewCapForMark(cap: number | null, mark: DayMark): number | null {
  if (cap === null) return null
  if (mark === 'lighter') return lighterCap(cap)
  if (mark === 'rest') return null
  return cap
}

export interface MarkTarget {
  /** The reviews the day aims at, or null when the deck has no limit to shrink from. */
  target: number | null
  /** True when the day reads as met before any review, which is the rest-day state. */
  metEarly: boolean
  /** The new-card target: 0 on a rest day, null where the deck has no separate new-card target. */
  newCardTarget: number | null
}

export function targetForMark(cap: number | null, mark: DayMark): MarkTarget {
  if (mark === 'rest') return { target: 0, metEarly: true, newCardTarget: 0 }
  if (cap === null) return { target: null, metEarly: false, newCardTarget: null }
  return {
    target: mark === 'lighter' ? lighterCap(cap) : cap,
    metEarly: false,
    newCardTarget: null,
  }
}

export interface DayPlan {
  dayKey: string
  /** JS weekday of the day key. */
  weekday: number
  mark: DayMark
  reviewCap: number | null
  target: number | null
  metEarly: boolean
  newCardTarget: number | null
}

export function planDay(cap: number | null, pattern: WeeklyPattern, dayKey: string): DayPlan {
  const mark = markForDay(pattern, dayKey)
  const { target, metEarly, newCardTarget } = targetForMark(cap, mark)
  return {
    dayKey,
    weekday: weekdayOf(dayKey),
    mark,
    reviewCap: reviewCapForMark(cap, mark),
    target,
    metEarly,
    newCardTarget,
  }
}

/** The plan for `days` consecutive days from `startKey`, inclusive. Pure: no card is read or moved. */
export function planDays(
  cap: number | null,
  pattern: WeeklyPattern,
  startKey: string,
  days: number = PREVIEW_DAYS,
): DayPlan[] {
  return Array.from({ length: Math.max(0, Math.trunc(days)) }, (_, i) =>
    planDay(cap, pattern, addDays(startKey, i)),
  )
}

/**
 * The reviews a full week aims at under a pattern: the sum of the seven day targets. Null when the
 * deck has no daily limit, so the caller shows that there is no number.
 */
export function weeklyReviewTarget(cap: number | null, pattern: WeeklyPattern): number | null {
  if (cap === null) return null
  return pattern.reduce((sum, mark) => sum + (targetForMark(cap, mark).target ?? 0), 0)
}

export interface PatternChangeRow {
  dayKey: string
  weekday: number
  before: DayPlan
  after: DayPlan
  changed: boolean
}

export interface PatternChangePreview {
  rows: PatternChangeRow[]
  changedDays: number
  weeklyBefore: number | null
  weeklyAfter: number | null
  /** Always zero: the preview shows targets and never moves a card (LWD-003 rule 3). */
  cardsMoved: 0
}

/**
 * What a change to the pattern does to the coming days, shown before the learner saves. Both sides
 * are planned from the same cap and start day, so the rows differ only where the marks differ.
 */
export function previewPatternChange(
  cap: number | null,
  current: WeeklyPattern,
  next: WeeklyPattern,
  startKey: string,
  days: number = PREVIEW_DAYS,
): PatternChangePreview {
  const before = planDays(cap, current, startKey, days)
  const after = planDays(cap, next, startKey, days)
  const rows: PatternChangeRow[] = before.map((b, i) => {
    const a = after[i] ?? b
    return {
      dayKey: b.dayKey,
      weekday: b.weekday,
      before: b,
      after: a,
      changed: b.mark !== a.mark || b.target !== a.target,
    }
  })
  return {
    rows,
    changedDays: rows.filter((row) => row.changed).length,
    weeklyBefore: weeklyReviewTarget(cap, current),
    weeklyAfter: weeklyReviewTarget(cap, next),
    cardsMoved: 0,
  }
}
