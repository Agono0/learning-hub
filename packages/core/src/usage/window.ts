/**
 * Meter windows (USE-002, spec 15.3).
 *
 * A meter's window is a calendar month in the workspace's billing timezone, a
 * rolling number of days, or no window at all (a level, like storage: rule 7).
 * The reset moment is always computable and always names its timezone (rules
 * 1 and 2). A boundary event exactly at the reset instant belongs to the NEW
 * window (rule 4): windows are half-open `[start, end)`. A window end is
 * stored with the meter row, so a later config change cannot move an existing
 * window's end (rule 8), and windows are computed from stored timestamps, so
 * a server clock change cannot create or skip one (rule 10).
 */

export type WindowKind = 'calendar-month' | 'rolling-days' | 'level'

export interface MeterWindow {
  kind: WindowKind
  /** Inclusive UTC instant the window starts at. */
  start: string
  /** Exclusive UTC instant the window ends at; null for a level (rule 7). */
  end: string | null
  /** IANA timezone the boundary was computed in; named in the UI (rule 2). */
  timeZone: string
}

/** Offset of `timeZone` at `utcMs`, in milliseconds (local minus UTC). */
function tzOffsetMs(timeZone: string, utcMs: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(utcMs))
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return asUtc - utcMs
}

/**
 * The UTC instant of local midnight on `year-month-day` in `timeZone`.
 * One refinement pass covers offset changes across a DST boundary.
 */
function zonedMidnightUtc(year: number, monthIndex: number, day: number, timeZone: string): number {
  const guess = Date.UTC(year, monthIndex, day, 0, 0, 0)
  let utc = guess - tzOffsetMs(timeZone, guess)
  utc = guess - tzOffsetMs(timeZone, utc)
  return utc
}

/** Local year/month of an instant in a timezone, via Intl parts. */
function localYearMonth(timeZone: string, utcMs: number): { year: number; monthIndex: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date(utcMs))
  const year = Number(parts.find((part) => part.type === 'year')?.value)
  const monthIndex = Number(parts.find((part) => part.type === 'month')?.value) - 1
  return { year, monthIndex }
}

export interface WindowSpec {
  kind: WindowKind
  /** For rolling-days: the frame length. */
  rollingDays?: number
}

/**
 * The window containing `now`.
 *
 * A short month is not padded: the end is the first of the next month
 * regardless of length (rule 6). For a rolling window the frame ends at
 * `now` and started `rollingDays` earlier; the next moment a unit becomes
 * available is per event, which the repo answers from stored event times
 * (rule 3).
 */
export function windowFor(spec: WindowSpec, timeZone: string, now: string): MeterWindow {
  const nowMs = Date.parse(now)
  if (Number.isNaN(nowMs)) throw new Error(`windowFor: invalid time "${now}"`)
  if (spec.kind === 'level') {
    return { kind: 'level', start: new Date(0).toISOString(), end: null, timeZone }
  }
  if (spec.kind === 'rolling-days') {
    const days = spec.rollingDays ?? 30
    return {
      kind: 'rolling-days',
      start: new Date(nowMs - days * 86_400_000).toISOString(),
      end: new Date(nowMs).toISOString(),
      timeZone,
    }
  }
  const { year, monthIndex } = localYearMonth(timeZone, nowMs)
  const start = zonedMidnightUtc(year, monthIndex, 1, timeZone)
  const end = zonedMidnightUtc(year, monthIndex + 1, 1, timeZone)
  return {
    kind: 'calendar-month',
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
    timeZone,
  }
}

/** True when `at` falls inside the window: half-open [start, end), so a boundary event is new (rule 4). */
export function windowContains(window: MeterWindow, at: string): boolean {
  const ms = Date.parse(at)
  if (ms < Date.parse(window.start)) return false
  if (window.end === null) return true
  return ms < Date.parse(window.end)
}

/** The reset moment a refusal message quotes (ENT-003 rule 3, USE-002 rule 9). */
export function nextResetAt(window: MeterWindow): string | null {
  return window.end
}
