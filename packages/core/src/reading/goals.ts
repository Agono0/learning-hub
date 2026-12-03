/**
 * Reading goals and gentle pacing (spec 18/23 BMK-005).
 *
 * A goal is off until the reader sets one, and it is a number with a bar, never a streak. Nothing here can
 * produce a penalty: missing a week has no message, the progress line names what is done and what is left, and
 * the keys this module returns are checked against a list that contains no "behind", "missed" or "streak"
 * wording. Reading time counts only while the page is in front of the reader and they are not idle: a gap
 * longer than the idle cutoff is time away, not time read.
 */

export const IDLE_CUTOFF_SECONDS = 30
export const MAX_WEEKLY_TARGET = 10000

export type GoalUnit = 'pages' | 'minutes'

export interface ReadingGoal {
  unit: GoalUnit
  perWeek: number
  paused: boolean
  updatedAt: string
}

/** Off by default: a reader who never asked for a goal has none. */
export const DEFAULT_GOAL: ReadingGoal | null = null

export type GoalResult =
  { ok: true; goal: ReadingGoal } | { ok: false; reason: 'bad-target' | 'bad-unit' }

export function setGoal(input: { unit: GoalUnit; perWeek: number; updatedAt: string }): GoalResult {
  if (input.unit !== 'pages' && input.unit !== 'minutes') return { ok: false, reason: 'bad-unit' }
  if (!Number.isInteger(input.perWeek) || input.perWeek < 1 || input.perWeek > MAX_WEEKLY_TARGET)
    return { ok: false, reason: 'bad-target' }
  return {
    ok: true,
    goal: { unit: input.unit, perWeek: input.perWeek, paused: false, updatedAt: input.updatedAt },
  }
}

export function pauseGoal(goal: ReadingGoal, paused: boolean, updatedAt: string): ReadingGoal {
  return { ...goal, paused, updatedAt }
}

export interface ReadingTick {
  /** Seconds since the epoch. */
  at: number
  /** The page is in front of the reader. */
  visible: boolean
  /** There was input inside the cutoff window. */
  active: boolean
}

/**
 * Seconds that count as reading: a gap counts when the page was visible and the reader was active, and the
 * gap is no longer than the idle cutoff. The first tick is a sample, not a span, so it adds nothing.
 */
export function activeSeconds(
  ticks: readonly ReadingTick[],
  idleCutoff = IDLE_CUTOFF_SECONDS,
): number {
  let total = 0
  for (let i = 1; i < ticks.length; i += 1) {
    const prev = ticks[i - 1]
    const next = ticks[i]
    if (prev === undefined || next === undefined) continue
    const gap = next.at - prev.at
    if (gap <= 0 || gap > idleCutoff) continue
    if (!prev.visible || !prev.active) continue
    total += gap
  }
  return total
}

/** The keys a progress line can use. None of them can scold. */
export const GOAL_MESSAGE_KEYS = [
  'l6.goal.off',
  'l6.goal.part',
  'l6.goal.met',
  'l6.goal.paused',
] as const
export type GoalMessageKey = (typeof GOAL_MESSAGE_KEYS)[number]

export interface GoalProgress {
  done: number
  target: number
  percent: number
  remaining: number
  messageKey: GoalMessageKey
}

/** Progress for the current week. A paused or absent goal answers null, and the card stays away. */
export function goalProgress(goal: ReadingGoal | null, done: number): GoalProgress | null {
  if (goal === null) return null
  const target = goal.perWeek
  const clamped = Math.max(0, done)
  const percent = Math.min(100, Math.round((clamped / target) * 100))
  return {
    done: clamped,
    target,
    percent,
    remaining: Math.max(0, target - clamped),
    messageKey: goal.paused ? 'l6.goal.paused' : clamped >= target ? 'l6.goal.met' : 'l6.goal.part',
  }
}

/** Local first: the newer edit wins when two devices both moved the goal. */
export function mergeGoals(
  local: ReadingGoal | null,
  remote: ReadingGoal | null,
): ReadingGoal | null {
  if (local === null) return remote
  if (remote === null) return local
  return remote.updatedAt > local.updatedAt ? remote : local
}
