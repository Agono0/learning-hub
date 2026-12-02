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
 * 1. Intervals under 3 days get no jitter.
 * 2. The jitter window (how far the interval may move either way) depends on
 *    the interval: 1 day under 7 days, 15% from 7 to 29 days, 5% from 30 days
 *    up. The window is at least 1 day. These bands are a choice made here,
 *    not taken from a verified source; see the PR for the reading.
 * 3. The offset is uniform over the window, both directions, and the result is
 *    never below 1 day.
 * 4. A disabled fuzz returns the interval unchanged (the test and export toggle).
 * 5. Fractional intervals are rounded to whole days before fuzzing, so a fuzzed
 *    interval is always a whole number of days.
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
  if (!enabled || !Number.isFinite(intervalDays) || intervalDays < FUZZ_MIN_INTERVAL_DAYS) {
    return { intervalDays, shiftDays: 0 }
  }
  const base = Math.round(intervalDays)
  if (base < FUZZ_MIN_INTERVAL_DAYS) return { intervalDays: base, shiftDays: 0 }
  const window = fuzzWindowDays(base)
  const span = window * 2 + 1
  const offset = (fuzzSeed(cardId, reviewCount) % span) - window
  const next = Math.max(1, base + offset)
  return { intervalDays: next, shiftDays: next - base }
}
