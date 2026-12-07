/**
 * Daily focus goal (AMB-903.4) — the target a learner sets for their own
 * focused minutes, and today's and this week's progress against it.
 *
 * Why this is its own module: the product already had three numbers about
 * study time and none of them was the learner's. `computeStreak` counts days
 * above a minimum, `weeklyGoalProgress` measures a week against a target, and
 * the dashboard drew "of 25 min goal" from a constant in `agenda.ts`
 * (`FOCUS_TARGET_MINUTES`). A person could not say "ninety minutes a day,
 * nothing on Fridays" anywhere, so the goal on screen was a single pomodoro
 * that nobody chose.
 *
 * Rules this module decides, so no two screens can disagree:
 *
 * 1. Minutes come from session records, summed per stored `localDate`
 *    (AMB-907 rule 1: a session counts toward the date it started in, and a
 *    session that crosses midnight counts entirely toward its start date).
 * 2. Minutes are floored, never rounded up: 59 seconds is not a minute
 *    (AMB-907 rule 5 — rounding is a display concern).
 * 3. A rest day has no goal. It is not a miss, it never breaks anything, and
 *    a day with a goal of zero reads as "off", not as "failed".
 * 4. A goal of 0 means the goal is off: progress reports `enabled: false`
 *    and no remaining minutes or blocks, rather than a zero target that
 *    looks like failure.
 * 5. Ratio is capped at 1 and `overMinutes` carries the excess, so a 3-hour
 *    day against a 90-minute goal reads as done, with the surplus stated
 *    once rather than as 200%.
 * 6. Blocks are a planning aid, not a second goal: `blocksRemaining` counts
 *    whole blocks of the learner's own block length that still fit, and
 *    `nextBlockMinutes` is the length of the next block — the block length,
 *    or the remainder when that is shorter, and 0 when the remainder is
 *    shorter than the smallest useful block (MIN_BLOCK_MINUTES). A goal is
 *    never "met" by starting a 1-minute block.
 * 7. Days after today inside the current week are marked `isFuture` and are
 *    never counted as misses.
 */

import {
  addDaysToKey,
  isoWeekday,
  sessionDayKey,
  weekStartFor,
  type DateKey,
} from '../focus/stats-rules'

/** Bounds a person can set. 0 is allowed and means "no goal". */
export const FOCUS_GOAL_MINUTES_RANGE = { min: 15, max: 600 } as const
export const FOCUS_BLOCK_MINUTES_RANGE = { min: 5, max: 120 } as const

/** Shortest block worth offering: below this it is a nudge, not a session (rule 6). */
export const MIN_BLOCK_MINUTES = 5

export interface FocusGoalSettings {
  /** Focused minutes a day. 0 turns the goal off (rule 4). */
  dailyMinutes: number
  /** Length of one focus block, for planning the remainder. */
  blockMinutes: number
  /** ISO weekdays (1 = Monday .. 7 = Sunday) with no goal (rule 3). */
  restDays: number[]
}

export const DEFAULT_FOCUS_GOAL_SETTINGS: Readonly<FocusGoalSettings> = Object.freeze({
  dailyMinutes: 90,
  blockMinutes: 25,
  restDays: [] as number[],
})

/** One validation problem, shaped like a schema-library issue so callers keep their reads. */
export interface FocusGoalSettingsIssue {
  path: (string | number)[]
  message: string
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const describe = (v: unknown): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v

/**
 * Validate stored/queried settings. Replaced the zod `focusGoalSettingsSchema` with the same
 * rules: a whole number of daily minutes inside the allowed range, a whole block length inside
 * its range, and up to seven ISO weekdays from 1 to 7. Unknown keys are dropped (the object was
 * not strict) and every bad field is reported in one pass.
 */
export function validateFocusGoalSettings(
  raw: unknown,
): { data: FocusGoalSettings } | { issues: FocusGoalSettingsIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: `Expected object, received ${describe(raw)}` }] }
  }
  const issues: FocusGoalSettingsIssue[] = []
  const integerInRange = (
    key: 'dailyMinutes' | 'blockMinutes',
    min: number,
    max: number,
  ): number | null => {
    const value = raw[key]
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      issues.push({ path: [key], message: `Expected number, received ${describe(value)}` })
      return null
    }
    if (!Number.isInteger(value)) {
      issues.push({ path: [key], message: 'Expected integer, received float' })
      return null
    }
    if (value < min) {
      issues.push({ path: [key], message: `Number must be greater than or equal to ${min}` })
      return null
    }
    if (value > max) {
      issues.push({ path: [key], message: `Number must be less than or equal to ${max}` })
      return null
    }
    return value
  }
  const dailyMinutes = integerInRange('dailyMinutes', 0, FOCUS_GOAL_MINUTES_RANGE.max)
  const blockMinutes = integerInRange(
    'blockMinutes',
    FOCUS_BLOCK_MINUTES_RANGE.min,
    FOCUS_BLOCK_MINUTES_RANGE.max,
  )
  const restDaysRaw = raw.restDays
  let restDays: number[] = []
  if (!Array.isArray(restDaysRaw)) {
    issues.push({
      path: ['restDays'],
      message: `Expected array, received ${describe(restDaysRaw)}`,
    })
  } else {
    if (restDaysRaw.length > 7) {
      issues.push({ path: ['restDays'], message: 'Array must contain at most 7 element(s)' })
    }
    restDaysRaw.forEach((day, index) => {
      if (typeof day !== 'number' || !Number.isInteger(day)) {
        issues.push({ path: ['restDays', index], message: 'Expected integer, received float' })
        return
      }
      if (day < 1 || day > 7) {
        issues.push({
          path: ['restDays', index],
          message: 'Number must be between 1 and 7 (ISO weekdays)',
        })
        return
      }
      restDays.push(day)
    })
  }
  if (issues.length > 0) return { issues }
  return {
    data: { dailyMinutes: dailyMinutes as number, blockMinutes: blockMinutes as number, restDays },
  }
}

/**
 * Reads settings from anything (stored JSON, query string, a hand-built
 * object) and returns a value every function below can trust: duplicates
 * dropped, weekdays sorted, and an invalid shape falling back to the
 * defaults rather than throwing inside a render.
 */
export function normalizeFocusGoalSettings(raw: unknown): FocusGoalSettings {
  const parsed = validateFocusGoalSettings(raw)
  if ('issues' in parsed) return { ...DEFAULT_FOCUS_GOAL_SETTINGS, restDays: [] }
  return {
    dailyMinutes: parsed.data.dailyMinutes,
    blockMinutes: parsed.data.blockMinutes,
    restDays: [...new Set(parsed.data.restDays)].sort((a, b) => a - b),
  }
}

/** The goal for one weekday: 0 when the goal is off or the day is a rest day (rules 3-4). */
export function goalMinutesForDay(settings: FocusGoalSettings, weekday: number): number {
  if (settings.dailyMinutes <= 0) return 0
  if (settings.restDays.includes(weekday)) return 0
  return settings.dailyMinutes
}

/** Focused whole minutes on one date key, floored (rules 1-2). */
export function focusedMinutesOn(
  records: readonly { localDate: string; focusedSeconds: number }[],
  key: DateKey,
): number {
  let seconds = 0
  for (const record of records) {
    if (sessionDayKey(record) === key) seconds += record.focusedSeconds
  }
  return Math.floor(seconds / 60)
}

export interface DayGoalProgress {
  /** False when the goal is off, so a screen can say nothing instead of "0 of 0". */
  enabled: boolean
  restDay: boolean
  focusedMinutes: number
  goalMinutes: number
  /** Minutes still owed today, 0 once met (rule 5). */
  remainingMinutes: number
  /** 0..1, capped (rule 5). */
  ratio: number
  met: boolean
  /** Minutes beyond the goal, stated once (rule 5). */
  overMinutes: number
  /** How many blocks of `blockMinutes` the goal itself is made of. */
  plannedBlocks: number
  /** Whole blocks that still fit in the remaining minutes. */
  blocksRemaining: number
  /** Suggested length of the next block, 0 when nothing useful fits (rule 6). */
  nextBlockMinutes: number
}

export interface DayGoalInput {
  records: readonly { localDate: string; focusedSeconds: number }[]
  todayKey: DateKey
  settings: FocusGoalSettings
}

export function dayGoalProgress(input: DayGoalInput): DayGoalProgress {
  const { settings } = input
  const weekday = isoWeekday(input.todayKey)
  const enabled = settings.dailyMinutes > 0
  const restDay = enabled && settings.restDays.includes(weekday)
  const goalMinutes = goalMinutesForDay(settings, weekday)
  const focusedMinutes = focusedMinutesOn(input.records, input.todayKey)
  const remainingMinutes = Math.max(0, goalMinutes - focusedMinutes)
  const met = goalMinutes > 0 && focusedMinutes >= goalMinutes
  const ratio = goalMinutes > 0 ? Math.min(1, focusedMinutes / goalMinutes) : 0
  // A day with no goal (off, or a rest day) has nothing to be over: minutes still
  // recorded on a rest day are reported as focus, never as a surplus.
  const overMinutes = goalMinutes > 0 ? Math.max(0, focusedMinutes - goalMinutes) : 0
  const plannedBlocks = goalMinutes > 0 ? Math.ceil(goalMinutes / settings.blockMinutes) : 0
  const blocksRemaining =
    remainingMinutes > 0 ? Math.floor(remainingMinutes / settings.blockMinutes) : 0
  const nextBlockMinutes =
    remainingMinutes >= MIN_BLOCK_MINUTES ? Math.min(settings.blockMinutes, remainingMinutes) : 0
  return {
    enabled,
    restDay,
    focusedMinutes,
    goalMinutes,
    remainingMinutes,
    ratio,
    met,
    overMinutes,
    plannedBlocks,
    blocksRemaining,
    nextBlockMinutes,
  }
}

export interface WeekGoalDay {
  key: DateKey
  weekday: number
  restDay: boolean
  goalMinutes: number
  focusedMinutes: number
  met: boolean
  /** After today: never a miss (rule 7). */
  isFuture: boolean
}

export interface WeekGoalProgress {
  days: WeekGoalDay[]
  /** Days with a goal that is already behind us or today. */
  goalDays: number
  metDays: number
  restDays: number
  focusedMinutes: number
  /** Sum of the goals for the days counted in `goalDays`. */
  goalMinutes: number
  /** 0..1, capped (rule 5). */
  ratio: number
  todayIndex: number
}

export interface WeekGoalInput {
  records: readonly { localDate: string; focusedSeconds: number }[]
  todayKey: DateKey
  settings: FocusGoalSettings
  /** 1 = Monday .. 7 = Sunday, the learner's own first day (AMB-300 rule 4). */
  firstDayOfWeek?: number
}

export function weekGoalProgress(input: WeekGoalInput): WeekGoalProgress {
  const { settings, todayKey } = input
  const weekStart = weekStartFor(todayKey, input.firstDayOfWeek ?? 1)
  const days: WeekGoalDay[] = []
  let goalDays = 0
  let metDays = 0
  let restDays = 0
  let focusedMinutes = 0
  let goalMinutes = 0

  for (let i = 0; i < 7; i++) {
    const key = addDaysToKey(weekStart, i)
    const weekday = isoWeekday(key)
    const restDay = settings.dailyMinutes > 0 && settings.restDays.includes(weekday)
    const dayGoal = goalMinutesForDay(settings, weekday)
    const dayMinutes = focusedMinutesOn(input.records, key)
    const isFuture = key > todayKey
    const met = dayGoal > 0 && dayMinutes >= dayGoal
    if (restDay) restDays += 1
    if (!isFuture) {
      focusedMinutes += dayMinutes
      if (dayGoal > 0) {
        goalDays += 1
        goalMinutes += dayGoal
        if (met) metDays += 1
      }
    }
    days.push({
      key,
      weekday,
      restDay,
      goalMinutes: dayGoal,
      focusedMinutes: dayMinutes,
      met,
      isFuture,
    })
  }

  return {
    days,
    goalDays,
    metDays,
    restDays,
    focusedMinutes,
    goalMinutes,
    ratio: goalMinutes > 0 ? Math.min(1, focusedMinutes / goalMinutes) : 0,
    todayIndex: days.findIndex((d) => d.key === todayKey),
  }
}
