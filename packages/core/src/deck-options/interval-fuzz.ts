/**
 * Interval fuzz (spec 02 SCH-004.1): a small, seeded jitter on review intervals
 * so cards learned on the same day do not all come back on the same day.
 *
 * Pure and deterministic: the offset comes from a hash of the card id and its
 * review count, never from a random source or a clock. Replaying the same
 * review log therefore gives the same schedule on every device (SCH-004.2
 * is the replay check; the two-device half is not done here).
 *
 * Rules:
 * 1. Intervals under 3 days get no jitter. With fuzz on, rounding runs first
 *    (rule 5), so a fractional interval below 3 rounds to a whole day below 3
 *    and stays there.
 * 2. The jitter window (how far the interval may move either way) depends on
 *    the interval: 1 day under 7 days, 15% from 7 to 29 days, 5% from 30 days
 *    up. The window is at least 1 day. These bands are a choice made here,
 *    not taken from a verified source; see the PR for the reading.
 * 3. The offset is uniform over the window, both directions, clipped at the
 *    3-day floor: an interval of 3 can move to 4 but never to 2.
 * 4. A disabled fuzz returns the interval unchanged, fractions included (the
 *    test and export toggle must leave the schedule as it was).
 * 5. With fuzz on, an interval is rounded to whole days before the floor check,
 *    so the result is always a whole number of days. Rule 4 covers the off case.
 * 6. A non-finite interval is not an interval: the scheduler cannot place a card
 *    NaN days out, so it goes to the 3-day floor rather than being passed on.
 *    This holds with fuzz off too, because rule 4 preserves a schedule and a
 *    NaN is not one.
 */

export const FUZZ_MIN_INTERVAL_DAYS = 3

/** Window half-width in days for an interval of `days` whole days. */
export function fuzzWindowDays(days: number): number {
  if (days < 7) return 1
  if (days < 30) return Math.max(1, Math.round(days * 0.15))
  return Math.max(1, Math.round(days * 0.05))
}

/** FNV-1a 32-bit hash of a string. Same input, same output, on every platform. */
export function fnv1a32(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}

/** The jitter seed for a card at a given review count. */
export function fuzzSeed(cardId: number, reviewCount: number): number {
  return fnv1a32(`${cardId}:${reviewCount}`)
}

export interface FuzzedInterval {
  /** The interval to schedule, in whole days. */
  intervalDays: number
  /** The signed change from the unfuzzed interval, in whole days. */
  shiftDays: number
}

/**
 * Fuzz one interval. `reviewCount` is the card's review count after this
 * review, so each review of the same card draws a fresh offset.
 */
export function fuzzInterval(
  intervalDays: number,
  cardId: number,
  reviewCount: number,
  enabled = true,
): FuzzedInterval {
  if (!Number.isFinite(intervalDays))
    return { intervalDays: FUZZ_MIN_INTERVAL_DAYS, shiftDays: 0 }
  if (!enabled) return { intervalDays, shiftDays: 0 }
  const base = Math.round(intervalDays)
  if (base < FUZZ_MIN_INTERVAL_DAYS) return { intervalDays: base, shiftDays: 0 }
  const window = fuzzWindowDays(base)
  // The range is clipped at the floor, so the result is never below 3 days.
  const low = Math.max(FUZZ_MIN_INTERVAL_DAYS, base - window)
  const high = base + window
  const span = high - low + 1
  const next = low + (fuzzSeed(cardId, reviewCount) % span)
  return { intervalDays: next, shiftDays: next - base }
}
