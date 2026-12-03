/**
 * Week numbers shown in month and week views (CAL-027). The number is cosmetic:
 * it is computed from the week-start setting and never touches scheduling.
 *
 * Two numbering rules:
 *  - "iso": ISO 8601. Weeks start on Monday; week 1 is the week holding the
 *    year's first Thursday. Numbers run 1 to 53 and never wrap into the next year.
 *  - "from-week-start": weeks start on the learner's chosen day; week 1 is the
 *    week that contains January 1 of the same year. Numbers run 1 to 54 and do
 *    not wrap, so late December can show a higher number than the next January's
 *    week 1 implies. This rule is the safest reading of the entry; the choice of
 *    "contains January 1" is a product decision and is listed as open in the PR.
 *
 * Pure module: no I/O, no clock reads. Days are `YYYY-MM-DD`.
 */

export type WeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type WeekNumbering =
  { kind: 'iso' } | { kind: 'from-week-start'; weekStartsOn: WeekStartsOn }

const DAY_MS = 24 * 60 * 60 * 1000
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

function assertDay(day: string): void {
  if (!DAY_RE.test(day)) throw new RangeError(`day must be YYYY-MM-DD, got "${day}"`)
  const ms = Date.parse(`${day}T00:00:00Z`)
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== day) {
    throw new RangeError(`not a real calendar day: "${day}"`)
  }
}

function utcMs(day: string): number {
  return Date.parse(`${day}T00:00:00Z`)
}

function shiftDay(day: string, deltaDays: number): string {
  return new Date(utcMs(day) + deltaDays * DAY_MS).toISOString().slice(0, 10)
}

/** Sunday is 0, Saturday is 6. */
function sundayBasedWeekday(day: string): number {
  return new Date(utcMs(day)).getUTCDay()
}

function startOfWeek(day: string, weekStartsOn: WeekStartsOn): string {
  const back = (sundayBasedWeekday(day) - weekStartsOn + 7) % 7
  return shiftDay(day, -back)
}

/** Week number of `day` under the given numbering. Throws RangeError on a bad day. */
export function weekNumber(day: string, numbering: WeekNumbering): number {
  assertDay(day)
  if (numbering.kind === 'iso') {
    const isoWeekday = ((sundayBasedWeekday(day) + 6) % 7) + 1 // Monday 1 .. Sunday 7
    const thursday = shiftDay(day, 4 - isoWeekday)
    const jan1 = `${thursday.slice(0, 4)}-01-01`
    return Math.floor((utcMs(thursday) - utcMs(jan1)) / DAY_MS / 7) + 1
  }
  const jan1 = `${day.slice(0, 4)}-01-01`
  const firstWeek = startOfWeek(jan1, numbering.weekStartsOn)
  const thisWeek = startOfWeek(day, numbering.weekStartsOn)
  return Math.round((utcMs(thisWeek) - utcMs(firstWeek)) / DAY_MS / 7) + 1
}
