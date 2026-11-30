/**
 * Week start and weekend days (CAL-001, CAL-002).
 *
 * Surfaces (weekly report, planner, date pickers, streak weeks) all read the
 * same two values instead of assuming a Monday or Sunday start. Nothing here
 * rewrites stored data: a week is a view over day keys.
 *
 * Defaults come from the runtime's CLDR week data (`Intl.Locale#weekInfo`)
 * when it exists. The research behind the spec did not observe the Arabic
 * values, so nothing is hard-coded for them: the explicit setting always
 * wins and a runtime without week data falls back to Monday and a Saturday
 * and Sunday weekend.
 */
import { addDaysToDayKey, diffDayKeys, parseDayKey } from './zone'

export const CALENDAR_WEEK_STARTS = ['sat', 'sun', 'mon'] as const
export type CalendarWeekStart = (typeof CALENDAR_WEEK_STARTS)[number]

/** Weekday ids in JS order: index 0 is Sunday. */
export const WEEKDAY_IDS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const
export type WeekdayId = (typeof WEEKDAY_IDS)[number]

export function isCalendarWeekStart(v: unknown): v is CalendarWeekStart {
  return typeof v === 'string' && (CALENDAR_WEEK_STARTS as readonly string[]).includes(v)
}

/** 0 (Sunday) to 6 (Saturday) for a day key. */
export function weekdayIndex(dayKey: string): number {
  const p = parseDayKey(dayKey)
  if (!p) throw new RangeError(`bad day key: ${dayKey}`)
  return new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()
}

export function weekdayIdOf(dayKey: string): WeekdayId {
  return WEEKDAY_IDS[weekdayIndex(dayKey)]!
}

const START_INDEX: Record<CalendarWeekStart, number> = { sat: 6, sun: 0, mon: 1 }

/** The weekday ids in display order for a week that starts on `start`. */
export function weekdayOrder(start: CalendarWeekStart): WeekdayId[] {
  const first = START_INDEX[start]
  return Array.from({ length: 7 }, (_, i) => WEEKDAY_IDS[(first + i) % 7]!)
}

/** The first day (as a key) of the week that contains `dayKey`. */
export function startOfWeekKey(dayKey: string, start: CalendarWeekStart): string {
  const back = (weekdayIndex(dayKey) - START_INDEX[start] + 7) % 7
  return addDaysToDayKey(dayKey, -back)
}

/** The seven day keys of the week that contains `dayKey`, in order. */
export function weekWindow(dayKey: string, start: CalendarWeekStart): string[] {
  const first = startOfWeekKey(dayKey, start)
  return Array.from({ length: 7 }, (_, i) => addDaysToDayKey(first, i))
}

/**
 * Which week a day is in, counted from a fixed anchor day: 0 for the anchor's
 * week, -1 for the week before. Streak weeks and weekly buckets use this, so
 * changing the start day moves boundaries without changing any stored row.
 */
export function weekNumberFrom(
  anchorKey: string,
  dayKey: string,
  start: CalendarWeekStart,
): number {
  const a = startOfWeekKey(anchorKey, start)
  const b = startOfWeekKey(dayKey, start)
  return Math.round(diffDayKeys(a, b) / 7)
}

/**
 * A rolling window of the last `weeks` whole weeks ending with the week of
 * `todayKey`. The weekly report asks for one week: Monday to Sunday for a
 * Monday start, Saturday to Friday for a Saturday start.
 */
export function recentWeeks(
  todayKey: string,
  start: CalendarWeekStart,
  weeks: number,
): Array<{ startKey: string; endKey: string }> {
  const count = Math.max(1, Math.min(520, Math.trunc(weeks)))
  const thisStart = startOfWeekKey(todayKey, start)
  return Array.from({ length: count }, (_, i) => {
    const startKey = addDaysToDayKey(thisStart, -7 * (count - 1 - i))
    return { startKey, endKey: addDaysToDayKey(startKey, 6) }
  })
}

/* ---------------------------------------------------------------------- */
/* Weekend                                                                */
/* ---------------------------------------------------------------------- */

export const DEFAULT_WEEKEND: readonly WeekdayId[] = ['sat', 'sun']

/**
 * A stored weekend list as a clean set: unknown ids dropped, duplicates
 * removed, canonical order. A weekend is a SET of weekdays, so a one-day or a
 * three-day weekend is fine. An empty set is allowed (no weekend); a set of
 * all seven days is not (every day off is no planning at all) and falls back
 * to the default.
 */
export function normalizeWeekend(stored: unknown): WeekdayId[] {
  if (!Array.isArray(stored)) return [...DEFAULT_WEEKEND]
  const set = new Set<WeekdayId>()
  for (const v of stored) {
    if (typeof v === 'string' && (WEEKDAY_IDS as readonly string[]).includes(v)) {
      set.add(v as WeekdayId)
    }
  }
  if (set.size === 7) return [...DEFAULT_WEEKEND]
  return WEEKDAY_IDS.filter((d) => set.has(d))
}

export function isWeekendDay(dayKey: string, weekend: readonly WeekdayId[]): boolean {
  return weekend.includes(weekdayIdOf(dayKey))
}

/** Day keys in [fromKey, toKey] that are NOT weekend days (rest-day planning). */
export function workingDays(
  fromKey: string,
  toKey: string,
  weekend: readonly WeekdayId[],
): string[] {
  const out: string[] = []
  const n = diffDayKeys(fromKey, toKey)
  for (let i = 0; i <= n; i++) {
    const k = addDaysToDayKey(fromKey, i)
    if (!isWeekendDay(k, weekend)) out.push(k)
  }
  return out
}

/* ---------------------------------------------------------------------- */
/* Locale defaults                                                        */
/* ---------------------------------------------------------------------- */

interface WeekInfoLike {
  firstDay?: number
  weekend?: number[]
}

function weekInfoOf(locale: string): WeekInfoLike | null {
  try {
    const l = new Intl.Locale(locale) as unknown as {
      getWeekInfo?: () => WeekInfoLike
      weekInfo?: WeekInfoLike
    }
    return l.getWeekInfo ? l.getWeekInfo() : (l.weekInfo ?? null)
  } catch {
    return null
  }
}

// CLDR numbers weekdays 1 (Monday) to 7 (Sunday).
const CLDR_TO_ID: Record<number, WeekdayId> = {
  1: 'mon',
  2: 'tue',
  3: 'wed',
  4: 'thu',
  5: 'fri',
  6: 'sat',
  7: 'sun',
}

/** The locale's week start when it is one of the three we offer, else Monday. */
export function defaultWeekStart(locale: string): CalendarWeekStart {
  const first = weekInfoOf(locale)?.firstDay
  const id = first ? CLDR_TO_ID[first] : undefined
  return id === 'sat' || id === 'sun' || id === 'mon' ? id : 'mon'
}

/** The locale's weekend, or Saturday and Sunday when the runtime has no data. */
export function defaultWeekend(locale: string): WeekdayId[] {
  const days = weekInfoOf(locale)?.weekend
  if (!days || days.length === 0) return [...DEFAULT_WEEKEND]
  return normalizeWeekend(days.map((d) => CLDR_TO_ID[d]).filter(Boolean))
}
