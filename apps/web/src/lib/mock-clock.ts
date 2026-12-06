/**
 * The countdown on a timed mock paper. One pure function so the arithmetic is tested on its own:
 * the screen once showed "20:60" on its first frame because the minutes were counted from elapsed
 * whole minutes and the seconds from a separate `60 - elapsed % 60`, which are not the same clock.
 * Here the time left is one number of seconds and the two fields are cut from it.
 */
export interface MockClock {
  minutes: number
  seconds: number
  /** The time is up. */
  over: boolean
  /** Two minutes or less are left (the warning tone). */
  low: boolean
}

export function mockClock(limitMinutes: number, startedAt: number, now: number): MockClock {
  const elapsed = Math.max(0, Math.floor((now - startedAt) / 1000))
  const left = Math.max(0, Math.round(limitMinutes * 60) - elapsed)
  return {
    minutes: Math.floor(left / 60),
    seconds: left % 60,
    over: left === 0,
    low: left <= 120,
  }
}

/** "m:ss", with the seconds always two digits. */
export function formatMockClock(c: MockClock): string {
  return `${c.minutes}:${String(c.seconds).padStart(2, '0')}`
}

/** How many more characters the worry dump needs before the timer may start. */
export const WORRY_DUMP_MIN_CHARS = 40
export function worryDumpShortfall(text: string): number {
  return Math.max(0, WORRY_DUMP_MIN_CHARS - text.trim().length)
}
