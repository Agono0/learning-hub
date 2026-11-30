/**
 * The calendar and region settings, resolved (CAL-001 to CAL-004, SET-036,
 * SET-037). One function turns stored values plus the locale and the device
 * zone into the values every surface needs, so no surface guesses a week
 * start, a weekend or a zone on its own.
 */
import {
  clampDayStartHour,
  defaultWeekStart,
  defaultWeekend,
  detectDeviceZone,
  hijriVariantFromLegacy,
  isCalendarWeekStart,
  isHijriVariant,
  isValidZone,
  normalizeWeekend,
  resolveZone,
  type CalendarWeekStart,
  type HijriVariant,
  type WeekdayId,
} from '../time-prefs'

export type DateOrder = 'auto' | 'dmy' | 'mdy' | 'ymd'
export type TimeCycle = 'auto' | '12h' | '24h'

/** Raw stored values. Any field may be missing or of the wrong type. */
export interface CalendarPrefsInput {
  weekStart?: unknown
  weekendAuto?: unknown
  weekend?: unknown
  timezone?: unknown
  dayStartHour?: unknown
  hijri?: unknown
  /** The older two-value setting (`gregorian` or `hijri`). */
  legacyCalendar?: unknown
  dateFormat?: unknown
  timeFormat?: unknown
}

export interface CalendarPrefs {
  weekStart: CalendarWeekStart
  weekend: WeekdayId[]
  /** The zone every day boundary uses. Never empty and always valid. */
  zone: string
  /** True when the zone is the device's because nothing valid is saved. */
  followsDevice: boolean
  dayStartHour: number
  hijri: HijriVariant
  dateOrder: DateOrder
  timeCycle: TimeCycle
}

export function resolveCalendarPrefs(
  input: CalendarPrefsInput,
  locale: string,
  deviceZone: string = detectDeviceZone(),
): CalendarPrefs {
  const weekStart =
    input.weekStart === 'auto' || !isCalendarWeekStart(input.weekStart)
      ? defaultWeekStart(locale)
      : input.weekStart
  const weekend =
    input.weekendAuto === false ? normalizeWeekend(input.weekend) : defaultWeekend(locale)
  const saved = typeof input.timezone === 'string' ? input.timezone : ''
  const followsDevice = saved === '' || !isValidZone(saved)
  // The new setting wins. The legacy value only speaks while the new one is off.
  const hijri: HijriVariant =
    isHijriVariant(input.hijri) && input.hijri !== 'off'
      ? input.hijri
      : hijriVariantFromLegacy(input.legacyCalendar)
  return {
    weekStart,
    weekend,
    zone: followsDevice ? resolveZone(deviceZone) : saved,
    followsDevice,
    dayStartHour: clampDayStartHour(input.dayStartHour),
    hijri,
    dateOrder:
      input.dateFormat === 'dmy' || input.dateFormat === 'mdy' || input.dateFormat === 'ymd'
        ? input.dateFormat
        : 'auto',
    timeCycle: input.timeFormat === '12h' || input.timeFormat === '24h' ? input.timeFormat : 'auto',
  }
}

/** Numeric date in the user's chosen order, with the locale's digits. `auto` uses the locale. */
export function formatDatePref(
  at: Date,
  prefs: Pick<CalendarPrefs, 'zone' | 'dateOrder'>,
  locale: string,
): string {
  const base = { timeZone: prefs.zone } as const
  if (prefs.dateOrder === 'auto') {
    return new Intl.DateTimeFormat(locale, { ...base, dateStyle: 'medium' }).format(at)
  }
  const parts = new Intl.DateTimeFormat(locale, {
    ...base,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const [y, m, d] = [get('year'), get('month'), get('day')]
  if (prefs.dateOrder === 'ymd') return `${y}-${m}-${d}`
  return prefs.dateOrder === 'mdy' ? `${m}/${d}/${y}` : `${d}/${m}/${y}`
}

/** Clock time in 12 or 24 hour form, in the user's zone. `auto` follows the locale. */
export function formatTimePref(
  at: Date,
  prefs: Pick<CalendarPrefs, 'zone' | 'timeCycle'>,
  locale: string,
): string {
  const opts: Intl.DateTimeFormatOptions = {
    timeZone: prefs.zone,
    hour: 'numeric',
    minute: '2-digit',
  }
  if (prefs.timeCycle !== 'auto') opts.hour12 = prefs.timeCycle === '12h'
  return new Intl.DateTimeFormat(locale, opts).format(at)
}
