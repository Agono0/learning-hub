/**
 * Streak rules (PLN-242): one ledger that says, for every day in a window,
 * whether the streak counted it, a freeze covered it, the weekend amulet
 * covered it, the learner paused it, it was a declared rest day, or it broke.
 *
 * Why this module exists. Two streak definitions already live in the app and
 * never meet:
 *
 * - `packages/core/src/streaks.ts` (`recordActivity`, `liveStreak`) owns the
 *   stored `streaks` row: freezes and the weekend amulet bridge a gap of
 *   exactly one missed day, and nothing else is bridged.
 * - `packages/core/src/settings/streak-pause.ts` (`streakState`) walks a set of
 *   studied days with declared pauses, and knows nothing about freezes.
 *
 * So a learner who declared a pause could still watch the stored streak break,
 * and no surface could say which day a freeze covered (PLN-242 rule 4). This
 * module is the single walk that applies both rule sets in one pass, plus
 * declared rest days, and reports the marks. It reads no clock and no zone:
 * the caller passes the local `today` key and the activity days it already
 * has. Freeze and amulet behaviour is a strict superset of `recordActivity`
 * for gaps of one day, which `streak-rules.test.ts` checks against it.
 *
 * Honesty rules this module keeps:
 * - A day with no recorded activity is never counted, whatever else it is.
 * - A freeze is only spent on a gap of exactly one missed day, and the marks
 *   say which day it covered. Freezes are never bought or granted (PLN-242
 *   rule 5); the caller passes the stored balance.
 * - Today is still open until it is over, so a missing today never breaks the
 *   streak and is marked `open`, not `missed`.
 * - Nothing here guesses history it does not have: days outside the window,
 *   or before the first recorded activity, are simply absent.
 */

/** A declared pause (CAL-005). Inclusive on both ends, `YYYY-MM-DD`. */
export interface LedgerPause {
  start: string
  end: string
}

/**
 * What happened to the streak on one day.
 *
 * - `counted` — real activity was recorded that day.
 * - `frozen` — no activity, but a freeze covered it; the streak survived.
 * - `amulet` — no activity on a weekend day the amulet covers; streak survived.
 * - `paused` — the learner declared this day paused; adds nothing, breaks nothing.
 * - `rest` — a declared rest weekday; adds nothing, breaks nothing.
 * - `open` — today, with no activity yet; the streak is neither extended nor broken.
 * - `missed` — no activity, nothing covered it, so the streak broke here.
 */
export type DayMark = 'counted' | 'frozen' | 'amulet' | 'paused' | 'rest' | 'open' | 'missed'

/** One day of the ledger, oldest first in {@link StreakLedger.days}. */
export interface LedgerDay {
  /** `YYYY-MM-DD`, the caller's local day. */
  date: string
  /** ISO weekday, Monday 1 through Sunday 7. */
  weekday: number
  mark: DayMark
  /** True when the source recorded activity that day, whatever the mark. */
  active: boolean
}

/** A freeze that was spent, and the missed day it covered. */
export interface SpentFreeze {
  /** 1 for the first freeze spent walking back from today. */
  index: number
  /** The missed day the freeze covered. */
  covered: string
}

/** Where the current streak stands, in words a surface can render. */
export type StreakStanding =
  | { kind: 'empty' }
  | { kind: 'paused'; until: string }
  | { kind: 'counted' }
  | { kind: 'open' }
  | { kind: 'protected'; by: 'freeze' | 'amulet'; covered: string }
  | { kind: 'broken'; on: string }

export interface StreakLedger {
  /** Days inside the window, oldest first. */
  days: LedgerDay[]
  /** Days the live streak counts inside the window. */
  current: number
  /** Longest run inside the window; never less than {@link current}. */
  best: number
  /** Freezes left after the walk. */
  freezesLeft: number
  /** Freezes the walk spent, newest gap first. */
  freezesUsed: SpentFreeze[]
  /**
   * The newest missed, uncovered day. While a streak is alive this is the day
   * before it started (what broke the previous one); when nothing is alive it
   * is the day the streak died.
   */
  brokenOn: string | null
  /** Where the streak stands today. */
  standing: StreakStanding
  /** How many days carry each mark. */
  counts: Record<DayMark, number>
}

export interface StreakLedgerOptions {
  /** The learner's local today, `YYYY-MM-DD`. */
  today: string
  /** Stored freeze balance. Never inferred, never increased here. */
  freezes?: number
  /** Whether the weekend amulet is active on the stored streak. */
  weekendAmulet?: boolean
  /** Declared pauses. A paused day adds nothing and breaks nothing. */
  pauses?: readonly LedgerPause[]
  /**
   * ISO weekdays (1 = Monday … 7 = Sunday) that never break the streak and
   * never add to it. Empty by default: a streak that counts rest days as
   * protected days must say so.
   */
  restDays?: readonly number[]
  /** How far back to walk. Default 182 days (two quarters). */
  windowDays?: number
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** True for a real calendar day key. Same contract as `isDayKey` in `settings/streak-pause`, renamed here so the two cannot be confused. */
export function isStreakDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY_KEY.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

/** The day key `delta` days from `day`. Pure calendar arithmetic, no zone. */
export function shiftDay(day: string, delta: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

/** ISO weekday of a day key: Monday 1 … Sunday 7. */
export function weekdayOfDayKey(day: string): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sunday
  return js === 0 ? 7 : js
}

/** True when `day` falls inside any pause. */
export function isDayPaused(day: string, pauses: readonly LedgerPause[]): boolean {
  return pauses.some((p) => day >= p.start && day <= p.end)
}

/** The last paused day of the pause that covers `day`, or null when none does. */
function pauseEndFor(day: string, pauses: readonly LedgerPause[]): string | null {
  let end: string | null = null
  for (const p of pauses) {
    if (day >= p.start && day <= p.end && (end === null || p.end > end)) end = p.end
  }
  return end
}

const EMPTY_COUNTS = (): Record<DayMark, number> => ({
  counted: 0,
  frozen: 0,
  amulet: 0,
  paused: 0,
  rest: 0,
  open: 0,
  missed: 0,
})

/**
 * Builds the ledger for one streak source.
 *
 * `activeDays` may contain anything outside the window; those days are ignored
 * for marks, but a day just outside the window still decides whether the oldest
 * day inside it is a one-day gap, so the run length at the edge is right.
 */
export function buildStreakLedger(
  activeDays: Iterable<string>,
  options: StreakLedgerOptions,
): StreakLedger {
  const { today } = options
  if (!isStreakDayKey(today)) throw new Error(`buildStreakLedger: today is not a day key: ${today}`)
  const freezes = Math.max(0, Math.trunc(options.freezes ?? 0))
  const weekendAmulet = options.weekendAmulet === true
  const pauses = options.pauses ?? []
  const restDays = new Set(options.restDays ?? [])
  const windowDays = Math.max(1, Math.trunc(options.windowDays ?? 182))

  const active = new Set<string>()
  for (const day of activeDays) if (isStreakDayKey(day)) active.add(day)

  const days: LedgerDay[] = []
  const counts = EMPTY_COUNTS()
  const freezesUsed: SpentFreeze[] = []
  let freezesLeft = freezes
  let run = 0
  let brokenOn: string | null = null
  let stopped = false
  let todayMark: DayMark = 'open'
  let protectedCovered: { by: 'freeze' | 'amulet'; covered: string } | null = null

  for (let i = 0; i < windowDays; i += 1) {
    const date = shiftDay(today, -i)
    const isActive = active.has(date)
    let mark: DayMark

    if (isDayPaused(date, pauses)) {
      mark = 'paused'
    } else if (isActive) {
      mark = 'counted'
      if (!stopped) run += 1
    } else if (i === 0) {
      // Today is still open: nothing recorded yet is not a miss.
      mark = 'open'
    } else if (restDays.has(weekdayOfDayKey(date))) {
      mark = 'rest'
    } else if (!stopped && isBridgeable(date, active, pauses)) {
      // A gap of exactly one missed day, bridged in the order PLN-242 states:
      // a freeze first, then the weekend amulet for a missed weekend day.
      if (freezesLeft > 0) {
        freezesLeft -= 1
        freezesUsed.push({ index: freezesUsed.length + 1, covered: date })
        mark = 'frozen'
        protectedCovered ??= { by: 'freeze', covered: date }
      } else if (weekendAmulet && isWeekendDay(date)) {
        mark = 'amulet'
        protectedCovered ??= { by: 'amulet', covered: date }
      } else {
        mark = 'missed'
        stopped = true
        brokenOn = date
      }
    } else {
      mark = 'missed'
      if (!stopped) {
        stopped = true
        brokenOn = date
      }
    }

    counts[mark] += 1
    days.push({ date, weekday: weekdayOfDayKey(date), mark, active: isActive })
    if (i === 0) todayMark = mark
  }

  const current = run
  return {
    days: days.reverse(),
    current,
    best: Math.max(current, longestRun(days)),
    freezesLeft,
    freezesUsed,
    brokenOn,
    standing: standingFor(
      todayMark,
      pauses,
      today,
      brokenOn,
      protectedCovered,
      current,
      counts.counted,
    ),
    counts,
  }
}

/** True when `date` is exactly one missed day away from recorded activity. */
function isBridgeable(date: string, active: Set<string>, pauses: readonly LedgerPause[]): boolean {
  const older = shiftDay(date, -1)
  if (active.has(older)) return true
  // A paused day between the gap and the activity is transparent: it breaks
  // nothing, so the day behind it is the one the gap is measured against.
  let probe = older
  for (let guard = 0; guard < 366 && isDayPaused(probe, pauses); guard += 1) {
    probe = shiftDay(probe, -1)
    if (active.has(probe)) return true
  }
  return false
}

function isWeekendDay(day: string): boolean {
  const wd = weekdayOfDayKey(day)
  return wd === 6 || wd === 7
}

/** Longest sequence of days with no `missed`, counted in `counted` days. */
function longestRun(days: readonly LedgerDay[]): number {
  let best = 0
  let run = 0
  for (const day of days) {
    if (day.mark === 'missed') {
      run = 0
      continue
    }
    if (day.mark === 'counted') {
      run += 1
      if (run > best) best = run
    }
  }
  return best
}

function standingFor(
  todayMark: DayMark,
  pauses: readonly LedgerPause[],
  today: string,
  brokenOn: string | null,
  protectedCovered: { by: 'freeze' | 'amulet'; covered: string } | null,
  current: number,
  countedDays: number,
): StreakStanding {
  const pauseEnd = pauseEndFor(today, pauses)
  if (pauseEnd !== null) return { kind: 'paused', until: pauseEnd }
  if (todayMark === 'counted') return { kind: 'counted' }
  if (todayMark === 'frozen' || todayMark === 'amulet') {
    return { kind: 'protected', by: todayMark === 'frozen' ? 'freeze' : 'amulet', covered: today }
  }
  if (protectedCovered && current > 0) {
    return { kind: 'protected', by: protectedCovered.by, covered: protectedCovered.covered }
  }
  if (todayMark === 'open' || todayMark === 'rest') {
    if (current > 0) return { kind: 'open' }
    // Nothing today and nothing to carry: a learner who studied earlier in the
    // window has a broken streak, not an empty one. Say which day ended it.
    if (brokenOn && countedDays > 0) return { kind: 'broken', on: brokenOn }
    return { kind: 'empty' }
  }
  if (brokenOn) return { kind: 'broken', on: brokenOn }
  return countedDays === 0 ? { kind: 'empty' } : { kind: 'broken', on: today }
}

/**
 * How the stored streak row and the day history compare.
 *
 * A surface must be able to say "the streak you have says 12; the last 182
 * days of activity show 12" and, when they differ, which side it believes and
 * why. This never picks silently: `agrees` is false and the caller decides what
 * to show.
 */
export interface StreakRecord {
  current: number
  lastActiveDate: string | null
}

export interface StreakReconciliation {
  agrees: boolean
  recorded: number
  fromHistory: number
  difference: number
  /** `agrees`, `record-ahead` (stored higher) or `history-ahead` (stored lower). */
  kind: 'agrees' | 'record-ahead' | 'history-ahead'
  /** One plain sentence a surface can show without inventing anything. */
  note: string
}

export function reconcileStreak(
  record: StreakRecord,
  ledger: StreakLedger,
  today: string,
): StreakReconciliation {
  const recorded = Math.max(0, Math.trunc(record.current))
  const fromHistory = ledger.current
  const difference = recorded - fromHistory
  // A record whose last active day is before the window cannot be checked.
  const outsideWindow =
    record.lastActiveDate !== null &&
    ledger.days.length > 0 &&
    (record.lastActiveDate < ledger.days[0]!.date || record.lastActiveDate > today)
  if (outsideWindow) {
    return {
      agrees: true,
      recorded,
      fromHistory,
      difference,
      kind: 'agrees',
      note: `Your streak of ${recorded} started before the ${ledger.days.length} days this view covers.`,
    }
  }
  if (difference === 0) {
    return {
      agrees: true,
      recorded,
      fromHistory,
      difference,
      kind: 'agrees',
      note:
        recorded === 0
          ? 'No streak yet: one review, focus session or habit is a day that counts.'
          : `Your streak of ${recorded} matches the days recorded here.`,
    }
  }
  if (difference > 0) {
    return {
      agrees: false,
      recorded,
      fromHistory,
      difference,
      kind: 'record-ahead',
      note: `Your streak says ${recorded}, but only ${fromHistory} days of activity are recorded here. These are the days this view can show.`,
    }
  }
  return {
    agrees: false,
    recorded,
    fromHistory,
    difference,
    kind: 'history-ahead',
    note: `The days here add up to ${fromHistory}, but your streak says ${recorded}. Today's activity may not have reached the streak yet.`,
  }
}

/**
 * The one line the streak card shows, as data: the number, and the single fact
 * that explains it (a pause until a date, a freeze covering a day, an open
 * today, or the day it broke).
 */
export interface StreakLine {
  current: number
  best: number
  freezesLeft: number
  weekendAmulet: boolean
  standing: StreakStanding
  /** Today, while the streak can still be extended, otherwise null. */
  breaksAfter: string | null
}

export function streakLine(ledger: StreakLedger, today: string): StreakLine {
  const atRisk =
    ledger.standing.kind === 'open' ||
    ledger.standing.kind === 'protected' ||
    ledger.standing.kind === 'counted'
  return {
    current: ledger.current,
    best: ledger.best,
    freezesLeft: ledger.freezesLeft,
    weekendAmulet: ledger.standing.kind === 'protected' && ledger.standing.by === 'amulet',
    standing: ledger.standing,
    breaksAfter: atRisk ? today : null,
  }
}
