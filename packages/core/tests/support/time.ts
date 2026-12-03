/**
 * The one fake clock for tests (spec 22.12, REL-1406 rule 1 and rule 5).
 *
 * The clock starts where the test says and only moves when the test moves it, so a test that reads
 * the clock twice sees the same instant unless it advanced in between. Every advance is recorded so
 * a failure message can say how far the clock moved rather than leaving the reader to guess.
 */

export interface FakeClock {
  /** Milliseconds since the epoch, frozen until the test advances it. */
  now(): number
  /** The same instant as an ISO string. */
  iso(): string
  /** Move forward by a positive number of milliseconds and return the new instant. */
  advance(ms: number): number
  /** Every advance, in order, for a failure message. */
  advances(): readonly number[]
  /** One line a test can put in an assertion message. */
  describe(): string
}

export function fakeClock(start: string | number): FakeClock {
  let current = typeof start === 'number' ? start : Date.parse(start)
  if (Number.isNaN(current)) throw new Error(`fakeClock needs a real start instant, got ${start}`)
  const moves: number[] = []

  return {
    now: () => current,
    iso: () => new Date(current).toISOString(),
    advance(ms: number) {
      if (!Number.isFinite(ms) || ms < 0) throw new Error('a fake clock only moves forward')
      current += ms
      moves.push(ms)
      return current
    },
    advances: () => [...moves],
    describe: () =>
      moves.length === 0
        ? `clock still at ${new Date(current).toISOString()}`
        : `clock at ${new Date(current).toISOString()} after ${moves.join(' + ')} ms`,
  }
}
