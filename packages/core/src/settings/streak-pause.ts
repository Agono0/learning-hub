/**
 * Learning HUB: streak pause ranges (CAL-005). A pause covers a date range the
 * user declared ahead of time. During it the streak neither grows nor breaks.
 * Pure rules over `YYYY-MM-DD` day keys: the caller supplies the user's local
 * day, so no clock or zone is read here.
 */

export interface StreakPause {
  id: string
  /** First paused day, inclusive. */
  start: string
  /** Last paused day, inclusive. */
  end: string
}

/** Only the user creates a pause (CAL-005 rule 4). Nothing infers one. */
export const PAUSE_ORIGINS = ['user'] as const
export type PauseOrigin = (typeof PAUSE_ORIGINS)[number]

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** True for a real calendar day key. */
export function isDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

/** The day key `delta` days from `day`. */
export function addDays(day: string, delta: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

export type PauseRejection =
  | 'origin-not-user'
  | 'invalid-day'
  | 'end-before-start'
  | 'starts-in-the-past'
  | 'overlaps-existing'

export type PauseResult = { ok: true; pause: StreakPause } | { ok: false; reason: PauseRejection }

/**
 * Validates a new pause. It must be declared ahead: it cannot start before
 * today, so a pause never repairs a day already missed (rule 2). It cannot
 * overlap another pause. Only the user can create one (rule 4).
 */
export function createPause(
  input: { id: string; start: unknown; end: unknown; origin: unknown },
  today: string,
  existing: readonly StreakPause[] = [],
): PauseResult {
  if (input.origin !== 'user') return { ok: false, reason: 'origin-not-user' }
  const { start, end } = input
  if (!isDayKey(start) || !isDayKey(end) || !isDayKey(today)) {
    return { ok: false, reason: 'invalid-day' }
  }
  if (end < start) return { ok: false, reason: 'end-before-start' }
  if (start < today) return { ok: false, reason: 'starts-in-the-past' }
  if (existing.some((p) => start <= p.end && p.start <= end)) {
    return { ok: false, reason: 'overlaps-existing' }
  }
  return { ok: true, pause: { id: input.id, start, end } }
}

/** True when `day` falls inside any pause. */
export function isPaused(day: string, pauses: readonly StreakPause[]): boolean {
  return pauses.some((p) => day >= p.start && day <= p.end)
}

export interface StreakState {
  /** Days in the streak. Paused days are not counted. */
  length: number
  /** `paused` while today is inside a pause: the display shows that, not a number (rule 3). */
  status: 'paused' | 'active' | 'none'
  /** The missed, unpaused day just before the streak. Null when there is no streak. */
  brokenOn: string | null
}

/**
 * Walks back from `today`. A studied day adds one. A paused day adds nothing
 * and breaks nothing, studied or not (rule 1). A missed, unpaused day ends the
 * streak, except today itself, which is still open. The walk stops after
 * `limit` days.
 */
export function streakState(
  studied: ReadonlySet<string>,
  pauses: readonly StreakPause[],
  today: string,
  limit = 3660,
): StreakState {
  let length = 0
  let brokenOn: string | null = null
  let day = today
  for (let i = 0; i < limit; i += 1) {
    if (isPaused(day, pauses)) {
      day = addDays(day, -1)
      continue
    }
    if (studied.has(day)) length += 1
    else if (day !== today) {
      brokenOn = day
      break
    }
    day = addDays(day, -1)
  }
  const status = isPaused(today, pauses) ? 'paused' : length > 0 ? 'active' : 'none'
  return { length, status, brokenOn: length > 0 ? brokenOn : null }
}

/** True when the streak-saver reminder must stay silent today (rule 1). */
export function streakSaverSilenced(today: string, pauses: readonly StreakPause[]): boolean {
  return isPaused(today, pauses)
}
