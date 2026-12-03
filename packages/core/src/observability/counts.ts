/**
 * The counts a feature must expose (spec 22.21, REL-2303).
 *
 * A feature that promises reliability publishes the counts its promise depends on, and a promise
 * without a count is a review failure rather than a sentence (rules 1, 2 and 8). Counts are read with
 * a bounded query and a screen never reads the rows to compute one (rule 3). A count is per UTC day
 * and the boundary is stated (rule 4). A count below the stated minimum is shown as a small number
 * rather than a percentage, so a two-event day cannot read as a 50 percent failure rate (rule 5), and
 * a count that has not been refreshed says when it was last computed (rule 6).
 */

export const MIN_RATE_SAMPLE = 100
export const MAX_COUNT_ROWS = 10_000
export const COUNT_DAY_BOUNDARY = 'UTC'

export interface Promise_ {
  readonly key: string
  readonly statement: string
  /** The counts the promise depends on. Empty means the feature promises nothing. */
  readonly counts: readonly string[]
}

export const PROMISES: readonly Promise_[] = [
  {
    key: 'notification-delivery',
    statement: 'A decided notification is delivered or suppressed with a reason.',
    counts: ['attempted', 'decided', 'suppressed', 'delivered'],
  },
  {
    key: 'sync-completion',
    statement: 'A sync that reports success has written its rows.',
    counts: ['attempted', 'succeeded', 'failed'],
  },
  {
    key: 'nothing-promised',
    statement: 'This feature makes no reliability promise.',
    counts: [],
  },
]

export interface CountSample {
  readonly key: string
  readonly count: number
  readonly computedAt: string
}

export interface CountView {
  readonly key: string
  /** A percentage only when the sample is large enough; otherwise a plain count. */
  readonly display: string
  readonly small: boolean
  readonly asOf: string
  readonly stale: boolean
}

/** Rules 5 and 6: a small number stays a number, and a stale count says when it was computed. */
export function countView(
  sample: CountSample,
  input: { readonly total: number; readonly now: string; readonly staleAfterMinutes?: number },
): CountView {
  const small = input.total < MIN_RATE_SAMPLE
  const display = small
    ? `${sample.count} of ${input.total}`
    : `${((sample.count / input.total) * 100).toFixed(1)} percent of ${input.total}`
  const staleAfter = (input.staleAfterMinutes ?? 60) * 60_000
  const stale = Date.parse(input.now) - Date.parse(sample.computedAt) > staleAfter
  return { key: sample.key, display, small, asOf: sample.computedAt, stale }
}

/** Rule 8: the promise list and the count list are one table, so this cannot come out empty-handed. */
export function promisesWithoutCounts(promises: readonly Promise_[] = PROMISES): readonly string[] {
  return promises
    .filter(
      (promise) =>
        promise.counts.length === 0 && !promise.statement.includes('no reliability promise'),
    )
    .map((promise) => promise.key)
}

/** Rule 3: a bounded read, and the count of what the read reached rather than the rows themselves. */
export function boundedCount(input: {
  readonly rowsReached: number
  readonly count: number
  readonly limit?: number
}): { readonly count: number; readonly reachedLimit: boolean } {
  const limit = input.limit ?? MAX_COUNT_ROWS
  if (limit > MAX_COUNT_ROWS) throw new Error('a count query is bounded by the maximum row limit')
  return { count: input.count, reachedLimit: input.rowsReached >= limit }
}

/** Rule 4: the day boundary is stated with the count, never assumed. */
export function dayBoundaryLine(): string {
  return `Counts are per day in ${COUNT_DAY_BOUNDARY}.`
}
