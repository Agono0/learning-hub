/**
 * Opt-in observance periods (ARE-085).
 *
 * A learner can mark days where they want less study, and say how much less.
 * Nothing here guesses: the periods are only ever the ones the learner created,
 * and the planner never infers one from a calendar, a region or a religion.
 */

export interface ObservancePeriod {
  /** First day covered, inclusive, as YYYY-MM-DD in the learner's zone. */
  from: string
  /** Last day covered, inclusive. */
  to: string
  /** Multiplier on that day's capacity, 0 to 1. 0.5 is half load. */
  loadFactor: number
  /** Optional label the learner typed, e.g. "fasting". */
  label?: string | null
}

export const MIN_LOAD_FACTOR = 0
export const MAX_LOAD_FACTOR = 1

function isDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
}

/** Problems with a period, or an empty list when it is valid. */
export function validateObservancePeriod(period: ObservancePeriod): string[] {
  const problems: string[] = []
  if (!isDay(period.from)) problems.push('from_not_a_day')
  if (!isDay(period.to)) problems.push('to_not_a_day')
  if (isDay(period.from) && isDay(period.to) && period.to < period.from)
    problems.push('ends_before_it_starts')
  if (
    !Number.isFinite(period.loadFactor) ||
    period.loadFactor < MIN_LOAD_FACTOR ||
    period.loadFactor > MAX_LOAD_FACTOR
  ) {
    problems.push('load_factor_out_of_range')
  }
  return problems
}

/**
 * The load factor for one day: the learner's own period when it covers the day,
 * otherwise 1. Overlapping periods take the lowest factor, so a stricter period
 * is never loosened by a looser one.
 */
export function loadFactorForDay(day: string, periods: readonly ObservancePeriod[]): number {
  let factor = 1
  for (const period of periods) {
    if (validateObservancePeriod(period).length > 0) continue
    if (day >= period.from && day <= period.to) factor = Math.min(factor, period.loadFactor)
  }
  return factor
}

/** A day's capacity after the learner's periods are applied. */
export function capacityForDay(
  day: string,
  perDayCapacity: number,
  periods: readonly ObservancePeriod[],
): number {
  const capacity = Math.max(0, perDayCapacity)
  return Math.floor(capacity * loadFactorForDay(day, periods))
}

/** The days in a plan's window that a period covers, for showing the effect (rule 3). */
export function observanceDaysInWindow(
  from: string,
  to: string,
  periods: readonly ObservancePeriod[],
): { day: string; loadFactor: number }[] {
  const covered: { day: string; loadFactor: number }[] = []
  if (!isDay(from) || !isDay(to) || to < from) return covered
  const cursor = new Date(`${from}T00:00:00Z`)
  const end = Date.parse(`${to}T00:00:00Z`)
  // Bounded so a mistyped window cannot spin: ten years of days at most.
  for (let i = 0; i < 3660 && cursor.getTime() <= end; i += 1) {
    const day = cursor.toISOString().slice(0, 10)
    const factor = loadFactorForDay(day, periods)
    if (factor !== 1) covered.push({ day, loadFactor: factor })
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return covered
}
