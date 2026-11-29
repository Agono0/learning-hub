/**
 * Periodic notes: weekly, monthly, quarterly and yearly (daily notes already
 * exist in `pages/daily.ts`).
 *
 * A periodic note is an ordinary `doc` page whose properties say which period
 * it covers: `period` (`weekly`, `monthly`, `quarterly`, `yearly`) and
 * `periodKey` (`2026-W48`, `2026-11`, `2026-Q4`, `2026`). `periodStart` and
 * `periodEnd` hold the first and last calendar day. No clock is read here: the
 * caller passes the local date, so every function is deterministic.
 *
 * Weeks follow ISO 8601 by default (Monday first, week 1 holds the first
 * Thursday). Other week starts (Sunday, Saturday) follow the same idea: the
 * week belongs to the year that holds its fourth day, and week 1 is the week
 * with the year's first such day. So `2026-W01` always starts in the first week
 * that is mostly inside 2026, whichever weekday the user's week begins on.
 */
import { isDailyDate } from '../pages/daily'
import { PageError, type Page } from '../pages/types'

export const PERIODIC_KINDS = ['weekly', 'monthly', 'quarterly', 'yearly'] as const
export type PeriodicKind = (typeof PERIODIC_KINDS)[number]

export function isPeriodicKind(value: unknown): value is PeriodicKind {
  return typeof value === 'string' && (PERIODIC_KINDS as readonly string[]).includes(value)
}

/** Property names a periodic page carries. */
export const PERIOD_PROPERTY = 'period'
export const PERIOD_KEY_PROPERTY = 'periodKey'
export const PERIOD_START_PROPERTY = 'periodStart'
export const PERIOD_END_PROPERTY = 'periodEnd'

/** `properties.role` of the page that supplies the template for one kind. */
export const PERIODIC_TEMPLATE_ROLES: Readonly<Record<PeriodicKind, string>> = {
  weekly: 'weekly-template',
  monthly: 'monthly-template',
  quarterly: 'quarterly-template',
  yearly: 'yearly-template',
}

export const WEEK_STARTS = ['monday', 'sunday', 'saturday'] as const
export type WeekStart = (typeof WEEK_STARTS)[number]
export const DEFAULT_WEEK_START: WeekStart = 'monday'

export function isWeekStart(value: unknown): value is WeekStart {
  return typeof value === 'string' && (WEEK_STARTS as readonly string[]).includes(value)
}

/** Day of the week index (0 = Sunday) on which a week starts. */
const WEEK_START_INDEX: Record<WeekStart, number> = { monday: 1, sunday: 0, saturday: 6 }

/** A calendar day as numbers. */
interface Ymd {
  y: number
  m: number
  d: number
}

function parseYmd(date: string): Ymd {
  if (!isDailyDate(date)) throw new PageError('invalid_date', 'A date is written YYYY-MM-DD')
  const [y, m, d] = date.split('-').map(Number)
  return { y, m, d }
}
function utcOf({ y, m, d }: Ymd): Date {
  const t = new Date(Date.UTC(2000, m - 1, d))
  t.setUTCFullYear(y)
  return t
}
function fromUtc(t: Date): Ymd {
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }
}
function pad(n: number, w = 2): string {
  return String(n).padStart(w, '0')
}
function fmt({ y, m, d }: Ymd): string {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`
}
/** Adds whole days to a date string (calendar arithmetic in UTC, no zones). */
export function shiftDate(date: string, days: number): string {
  const t = utcOf(parseYmd(date))
  t.setUTCDate(t.getUTCDate() + days)
  return fmt(fromUtc(t))
}
/** Weekday of a date, 0 = Sunday. */
export function weekdayIndex(date: string): number {
  return utcOf(parseYmd(date)).getUTCDay()
}
function dayOfYear({ y, m, d }: Ymd): number {
  const start = Date.UTC(2000, 0, 1)
  const t = utcOf({ y, m, d }).getTime()
  const jan1 = new Date(start)
  jan1.setUTCFullYear(y)
  return Math.round((t - jan1.getTime()) / 86_400_000) + 1
}
export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
}
export function daysInMonth(y: number, m: number): number {
  return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
}

/** First day of the week that holds `date`. */
export function weekStartOf(date: string, weekStart: WeekStart = DEFAULT_WEEK_START): string {
  const back = (weekdayIndex(date) - WEEK_START_INDEX[weekStart] + 7) % 7
  return shiftDate(date, -back)
}

/** The week's year and number. The week belongs to the year of its fourth day. */
function weekIdentity(
  date: string,
  weekStart: WeekStart,
): { year: number; week: number; start: string } {
  const start = weekStartOf(date, weekStart)
  const anchor = fromUtc(utcOf(parseYmd(shiftDate(start, 3))))
  const week = Math.floor((dayOfYear(anchor) - 1) / 7) + 1
  return { year: anchor.y, week, start }
}

/** Number of weeks in a year under a week start rule (52 or 53). */
export function weeksInYear(year: number, weekStart: WeekStart = DEFAULT_WEEK_START): number {
  // The last day of the year always falls in the last week of that year or in
  // week 1 of the next. Step back until the week belongs to this year.
  let probe = `${pad(year, 4)}-12-31`
  for (let i = 0; i < 7; i++) {
    const id = weekIdentity(probe, weekStart)
    if (id.year === year) return id.week
    probe = shiftDate(probe, -1)
  }
  return 52
}

/** The key that names the period of `kind` holding `date`. */
export function periodKeyFor(
  kind: PeriodicKind,
  date: string,
  weekStart: WeekStart = DEFAULT_WEEK_START,
): string {
  const { y, m } = parseYmd(date)
  switch (kind) {
    case 'weekly': {
      const w = weekIdentity(date, weekStart)
      return `${pad(w.year, 4)}-W${pad(w.week)}`
    }
    case 'monthly':
      return `${pad(y, 4)}-${pad(m)}`
    case 'quarterly':
      return `${pad(y, 4)}-Q${Math.floor((m - 1) / 3) + 1}`
    case 'yearly':
      return pad(y, 4)
  }
}

/** A period with its first and last day (both inclusive). */
export interface PeriodRange {
  kind: PeriodicKind
  key: string
  start: string
  end: string
}

const WEEK_KEY = /^(\d{4})-W(\d{2})$/
const MONTH_KEY = /^(\d{4})-(\d{2})$/
const QUARTER_KEY = /^(\d{4})-Q([1-4])$/
const YEAR_KEY = /^(\d{4})$/

/** Reads a key back into its range, or null when the key is not valid for the kind. */
export function parsePeriodKey(
  kind: PeriodicKind,
  key: string,
  weekStart: WeekStart = DEFAULT_WEEK_START,
): PeriodRange | null {
  if (typeof key !== 'string') return null
  switch (kind) {
    case 'weekly': {
      const m = WEEK_KEY.exec(key)
      if (!m) return null
      const year = Number(m[1])
      const week = Number(m[2])
      if (year < 1 || week < 1 || week > weeksInYear(year, weekStart)) return null
      // The first week holds the year's first fourth-day, so find it from Jan 4 backwards.
      // Jan 4 is at most six days after the first week's fourth day, so scan a short window.
      const jan1 = `${pad(year, 4)}-01-01`
      let first = weekStartOf(jan1, weekStart)
      while (
        weekIdentity(first, weekStart).year !== year ||
        weekIdentity(first, weekStart).week !== 1
      )
        first = shiftDate(first, 7)
      const start = shiftDate(first, (week - 1) * 7)
      return { kind, key, start, end: shiftDate(start, 6) }
    }
    case 'monthly': {
      const m = MONTH_KEY.exec(key)
      if (!m) return null
      const [y, mo] = [Number(m[1]), Number(m[2])]
      if (y < 1 || mo < 1 || mo > 12) return null
      return {
        kind,
        key,
        start: `${pad(y, 4)}-${pad(mo)}-01`,
        end: `${pad(y, 4)}-${pad(mo)}-${pad(daysInMonth(y, mo))}`,
      }
    }
    case 'quarterly': {
      const m = QUARTER_KEY.exec(key)
      if (!m) return null
      const y = Number(m[1])
      const q = Number(m[2])
      if (y < 1) return null
      const startMonth = (q - 1) * 3 + 1
      const endMonth = startMonth + 2
      return {
        kind,
        key,
        start: `${pad(y, 4)}-${pad(startMonth)}-01`,
        end: `${pad(y, 4)}-${pad(endMonth)}-${pad(daysInMonth(y, endMonth))}`,
      }
    }
    case 'yearly': {
      const m = YEAR_KEY.exec(key)
      if (!m || Number(m[1]) < 1) return null
      return { kind, key, start: `${key}-01-01`, end: `${key}-12-31` }
    }
  }
}

/** The range of the period holding `date`. */
export function periodRangeFor(
  kind: PeriodicKind,
  date: string,
  weekStart: WeekStart = DEFAULT_WEEK_START,
): PeriodRange {
  const key = periodKeyFor(kind, date, weekStart)
  const range = parsePeriodKey(kind, key, weekStart)
  if (!range) throw new PageError('invalid_period', 'That date has no period of this kind')
  return range
}

/** Requires a valid key and returns its range. */
export function requirePeriodKey(
  kind: PeriodicKind,
  key: string,
  weekStart: WeekStart = DEFAULT_WEEK_START,
): PeriodRange {
  const range = parsePeriodKey(kind, key, weekStart)
  if (!range) throw new PageError('invalid_period', `Not a valid ${kind} period: ${String(key)}`)
  return range
}

/** The period `delta` steps away (negative for earlier). */
export function shiftPeriod(
  kind: PeriodicKind,
  key: string,
  delta: number,
  weekStart: WeekStart = DEFAULT_WEEK_START,
): string {
  const range = requirePeriodKey(kind, key, weekStart)
  const n = Math.trunc(delta)
  switch (kind) {
    case 'weekly':
      return periodKeyFor(kind, shiftDate(range.start, n * 7), weekStart)
    case 'monthly': {
      const { y, m } = parseYmd(range.start)
      const idx = y * 12 + (m - 1) + n
      return `${pad(Math.floor(idx / 12), 4)}-${pad((idx % 12) + 1)}`
    }
    case 'quarterly': {
      const { y, m } = parseYmd(range.start)
      const idx = y * 4 + Math.floor((m - 1) / 3) + n
      return `${pad(Math.floor(idx / 4), 4)}-Q${(idx % 4) + 1}`
    }
    case 'yearly':
      return pad(Number(key) + n, 4)
  }
}

/** The key of the period one level up that contains this one (week to its month is not defined). */
export function enclosingPeriodKey(
  kind: PeriodicKind,
  key: string,
  weekStart: WeekStart = DEFAULT_WEEK_START,
): { kind: PeriodicKind; key: string } | null {
  const range = requirePeriodKey(kind, key, weekStart)
  switch (kind) {
    case 'weekly':
      return null
    case 'monthly':
      return { kind: 'quarterly', key: periodKeyFor('quarterly', range.start) }
    case 'quarterly':
      return { kind: 'yearly', key: periodKeyFor('yearly', range.start) }
    case 'yearly':
      return null
  }
}

/** Every calendar day of a period, in order. Bounded: a year has at most 366. */
export function daysOfPeriod(range: Pick<PeriodRange, 'start' | 'end'>): string[] {
  const out: string[] = []
  let d = range.start
  for (let i = 0; i < 400 && d <= range.end; i++) {
    out.push(d)
    d = shiftDate(d, 1)
  }
  return out
}

/** The months of a quarter or year, as `YYYY-MM` keys. */
export function monthsOfPeriod(range: Pick<PeriodRange, 'start' | 'end'>): string[] {
  const out: string[] = []
  const end = range.end.slice(0, 7)
  let cur = range.start.slice(0, 7)
  for (let i = 0; i < 12 && cur <= end; i++) {
    out.push(cur)
    cur = shiftPeriod('monthly', cur, 1)
  }
  return out
}

/** The default page title for a period. Plain and sortable, like the daily note title. */
export function periodTitle(kind: PeriodicKind, key: string): string {
  requirePeriodKey(kind, key)
  return key
}

/** Properties written to a new periodic page. */
export function periodProperties(
  kind: PeriodicKind,
  key: string,
  weekStart: WeekStart = DEFAULT_WEEK_START,
): Record<string, unknown> {
  const range = requirePeriodKey(kind, key, weekStart)
  return {
    [PERIOD_PROPERTY]: kind,
    [PERIOD_KEY_PROPERTY]: key,
    [PERIOD_START_PROPERTY]: range.start,
    [PERIOD_END_PROPERTY]: range.end,
  }
}

/** True when the key has the right shape for the kind (the week number range is not checked). */
function keyShapeOk(kind: PeriodicKind, key: string): boolean {
  switch (kind) {
    case 'weekly':
      return WEEK_KEY.test(key)
    case 'monthly':
      return parsePeriodKey('monthly', key) !== null
    case 'quarterly':
      return QUARTER_KEY.test(key)
    case 'yearly':
      return YEAR_KEY.test(key)
  }
}

/** The periodic identity a page carries, or null when it is not a periodic note. */
export function periodOf(
  page: Pick<Page, 'kind' | 'properties'>,
): { kind: PeriodicKind; key: string } | null {
  if (page.kind !== 'doc') return null
  const kind = page.properties[PERIOD_PROPERTY]
  const key = page.properties[PERIOD_KEY_PROPERTY]
  if (!isPeriodicKind(kind) || typeof key !== 'string') return null
  return keyShapeOk(kind, key) ? { kind, key } : null
}

/**
 * The periodic page for a kind and key in one workspace. A live page wins.
 * Otherwise the most recently trashed one comes back, so opening a period
 * restores it instead of creating a second note (the rule daily notes use).
 */
export function findPeriodicPage(
  pages: Iterable<Page>,
  workspaceId: string,
  kind: PeriodicKind,
  key: string,
): Page | null {
  const live: Page[] = []
  const trashed: Page[] = []
  for (const p of pages) {
    if (p.workspaceId !== workspaceId) continue
    const id = periodOf(p)
    if (!id || id.kind !== kind || id.key !== key) continue
    ;(p.deletedAt === null ? live : trashed).push(p)
  }
  const byAge = (a: Page, b: Page) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)
  if (live.length) return live.sort(byAge)[0]
  return trashed.sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0) || byAge(a, b))[0] ?? null
}

/** The live template page for a kind, if the workspace has one. */
export function findPeriodicTemplate(
  pages: Iterable<Page>,
  workspaceId: string,
  kind: PeriodicKind,
): Page | null {
  const found = [...pages]
    .filter(
      (p) =>
        p.workspaceId === workspaceId &&
        p.kind === 'template' &&
        p.deletedAt === null &&
        p.properties.role === PERIODIC_TEMPLATE_ROLES[kind],
    )
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
  return found[0] ?? null
}

/** Live periodic pages of one kind, newest period first, for the list in the UI. */
export function listPeriodicPages(
  pages: Iterable<Page>,
  workspaceId: string,
  kind: PeriodicKind,
  limit = 60,
): Page[] {
  return [...pages]
    .filter((p) => p.workspaceId === workspaceId && p.deletedAt === null)
    .filter((p) => periodOf(p)?.kind === kind)
    .sort((a, b) => periodOf(b)!.key.localeCompare(periodOf(a)!.key))
    .slice(0, Math.max(0, limit))
}

/**
 * Navigation for a periodic note: the previous, current and next keys, so a
 * template can link `[[2026-W47]]` and `[[2026-W49]]`, and the UI can offer
 * previous and next buttons without loading anything.
 */
export function periodNeighbours(
  kind: PeriodicKind,
  key: string,
  weekStart: WeekStart = DEFAULT_WEEK_START,
): { previous: string; next: string } {
  return {
    previous: shiftPeriod(kind, key, -1, weekStart),
    next: shiftPeriod(kind, key, 1, weekStart),
  }
}
