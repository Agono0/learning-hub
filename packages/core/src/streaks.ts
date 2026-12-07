/**
 * Streak logic — forgiving by design (Duolingo data: streaks + freezes = 3.6× retention;
 * GitHub's unforgiving streaks create guilt — we avoid that).
 * Pure functions; DB layer applies them.
 */

export interface StreakState {
  current: number
  best: number
  lastActiveDate: string | null // YYYY-MM-DD
  freezes: number
  weekendAmulet: boolean
}

const DAY_MS = 86_400_000

/**
 * Day key of `date` in the user's local day. `offsetMinutes` follows
 * `Date#getTimezoneOffset()` semantics — the value the client passes is
 * `new Date().getTimezoneOffset()`: minutes to ADD to local time to get UTC
 * (negative east of UTC, e.g. -120 for UTC+2, +300 for UTC-5).
 *
 * There is no default. It used to default to 0, which silently meant the UTC bucket for every
 * caller that omitted it - the bug in #2905. A caller that really wants the UTC bucket says so by
 * passing 0, and one that has no offset to hand (a stored row written before offsets existed) says
 * that at the call site instead of inheriting it.
 */
export function localDayKey(d: Date, offsetMinutes: number): string {
  // A required argument is only an invariant while something enforces it. Typecheck does not run on
  // this box and no workflow runs on a head (#4467, #4981), so a caller that omits the offset would
  // silently get the UTC bucket back - the #2905 bug, restored without a single test going red
  // (#5103). This is the check that fails instead.
  if (!Number.isFinite(offsetMinutes)) {
    throw new TypeError('localDayKey needs the offset: omitting it silently returns a UTC day')
  }
  return new Date(d.getTime() - offsetMinutes * 60_000).toISOString().slice(0, 10)
}

/**
 * Day bucket for streaks/quests/journal. UTC by default; pass the client's
 * `new Date().getTimezoneOffset()` to bucket by the user's local day instead
 * (see {@link localDayKey}).
 *
 * The 0 default stays here on purpose: this is the historical UTC bucket that `dateKeyOf` and the
 * study-plan day arithmetic call with one argument, and #2905 is about the local function that
 * looked local and was not. Moving this default is a separate change with its own call sites.
 */
export function dayKey(d: Date, offsetMinutes = 0): string {
  return localDayKey(d, offsetMinutes)
}

/**
 * Day key from either a Date (UTC bucket, same as `dayKey(d)`) or a string
 * (first 10 chars — a `'YYYY-MM-DD…'` value is used as-is). Shared util for
 * analytics/motivation/quotes/curriculum; UTC-based to preserve the behavior
 * every call site had before the dedupe.
 */
export function dateKeyOf(date: Date | string): string {
  return typeof date === 'string' ? date.slice(0, 10) : dayKey(date)
}

/**
 * Weekend check (Sat/Sun) in the same shifted day as
 * `dayKey(d, offsetMinutes)` — must agree with the local day bucket, so
 * `isWeekend` takes the same offset the streak logic buckets by.
 */
export function isWeekend(d: Date, offsetMinutes = 0): boolean {
  const day = new Date(d.getTime() - offsetMinutes * 60_000).getUTCDay()
  return day === 0 || day === 6
}

/** Record activity on `today`. Returns the new state. */
export function recordActivity(state: StreakState, today: Date, offsetMinutes = 0): StreakState {
  const key = dayKey(today, offsetMinutes)
  if (state.lastActiveDate && key <= state.lastActiveDate) return state // already counted today or earlier
  const gapDays = state.lastActiveDate
    ? Math.round(
        (Date.parse(key + 'T00:00:00Z') - Date.parse(state.lastActiveDate + 'T00:00:00Z')) / DAY_MS,
      )
    : Infinity
  if (state.lastActiveDate === null || gapDays === 1) {
    const current = state.current + 1
    return { ...state, current, best: Math.max(state.best, current), lastActiveDate: key }
  }
  if (gapDays === 2) {
    // missed exactly one day — try protections in order: freeze → weekend amulet
    if (state.freezes > 0) {
      const current = state.current + 1
      return {
        ...state,
        freezes: state.freezes - 1,
        current,
        best: Math.max(state.best, current),
        lastActiveDate: key,
      }
    }
    if (state.weekendAmulet) {
      // The amulet covers a missed WEEKEND day (PLN-242), so test the missed
      // day - the local day before the return day - not the day of return.
      // The key is already the local date, so the UTC weekday of the parsed
      // key is the local weekday.
      const missedDay = new Date(Date.parse(key + 'T00:00:00Z') - DAY_MS).getUTCDay()
      if (missedDay === 0 || missedDay === 6) {
        const current = state.current + 1
        return { ...state, current, best: Math.max(state.best, current), lastActiveDate: key }
      }
    }
  }
  // streak broken — fresh start framing (fresh-start effect, not guilt)
  return { ...state, current: 1, best: state.best, lastActiveDate: key }
}

/**
 * The streak as it stands right now: the stored `current` only while it is
 * still alive — i.e. activity today would extend it under the same rules as
 * {@link recordActivity} (consecutive day, freeze, weekend amulet). A stored
 * streak whose gap can no longer be bridged reads as 0.
 */
export function liveStreak(state: StreakState, now: Date, offsetMinutes = 0): number {
  if (!state.lastActiveDate || state.current <= 0) return 0
  if (dayKey(now, offsetMinutes) <= state.lastActiveDate) return state.current
  return recordActivity(state, now, offsetMinutes).current > state.current ? state.current : 0
}

/**
 * The days a learner actually lived (spec 10.103 TZX-001.1, TZX-001.6).
 *
 * A review joins the day its local wall clock said in the zone it was recorded in, so the key is
 * computed from the offset stored on the row rather than from wherever the reader happens to be.
 * Rows without an offset fall back to UTC, which is what they meant when they were written.
 */
export interface ZonedReview {
  reviewedAt: string
  zoneOffsetMinutes?: number | null
}

export function livedDayKey(review: ZonedReview): string {
  const at = new Date(review.reviewedAt)
  if (Number.isNaN(at.getTime())) return ''
  return localDayKey(at, review.zoneOffsetMinutes ?? 0)
}

/**
 * The streak across a zone seam (TZX-001.3): "a review on every lived day".
 *
 * Consecutive day keys continue the run. A single skipped calendar date also continues it when the
 * two reviews were recorded in zones at least twelve hours apart, because that is a flight, not a
 * missed day: flying east the calendar loses a date and the learner still reviewed every day they
 * lived. Anything else ends the run. A westward flight, where one date holds two day keys' worth of
 * reviews, needs no special case: both reviews land on days in sequence.
 */
export function streakOverLivedDays(reviews: ZonedReview[], nowKey?: string): number {
  const keys = reviews
    .map(livedDayKey)
    .filter((key) => key !== '')
    .filter((key, index, all) => index === 0 || key !== all[index - 1])
  if (keys.length === 0) return 0
  const unique = [...new Set(keys)].sort()
  let run = 1
  let best = 1
  for (let i = 1; i < unique.length; i += 1) {
    const previous = Date.parse(`${unique[i - 1]}T00:00:00Z`)
    const current = Date.parse(`${unique[i]}T00:00:00Z`)
    const gapDays = Math.round((current - previous) / DAY_MS)
    const previousOffset = offsetFor(reviews, unique[i - 1])
    const currentOffset = offsetFor(reviews, unique[i])
    const seam = Math.abs(currentOffset - previousOffset) >= 12 * 60
    if (gapDays === 1 || (gapDays === 2 && seam)) {
      run += 1
    } else if (gapDays > 1) {
      run = 1
    }
    best = Math.max(best, run)
  }
  if (nowKey && !unique.includes(nowKey)) {
    const last = Date.parse(`${unique[unique.length - 1]}T00:00:00Z`)
    const today = Date.parse(`${nowKey}T00:00:00Z`)
    if (Math.round((today - last) / DAY_MS) > 1) return 0
  }
  return best
}

function offsetFor(reviews: ZonedReview[], dayKeyValue: string): number {
  const match = reviews.find((review) => livedDayKey(review) === dayKeyValue)
  return match?.zoneOffsetMinutes ?? 0
}
