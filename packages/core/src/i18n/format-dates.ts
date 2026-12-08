/**
 * Date, time and duration formatting (I18N-004/005, LAN-004, FMT-001 rule 4).
 *
 * These three helpers live here rather than in `i18n/index.ts` for one measured reason. The app's
 * `lib/format.ts` is imported by 65 files, and a route that reaches it must not carry the catalog
 * registry. `i18n/index.ts` imports `./catalogs/registry` at module scope, so importing a date
 * helper from there costs a route the whole catalog machinery: 5,447 KB in isolation with esbuild,
 * against 1 KB for `./format-options`, which is everything these three need. They are re-exported
 * from `i18n/index.ts`, so the public surface is unchanged.
 */
import {
  formatNumber,
  INVALID_NUMBER_DASH,
  withNumberingSystem,
  type NumeralPreference,
} from './format-options'

/**
 * Formats a duration in minutes as "h:mm" using locale digits rules. A
 * non-finite duration returns the dash alone rather than "—:0—", so a missing
 * value reads as one placeholder (FMT-001 rule 4).
 */
export function formatMinutes(
  totalMinutes: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string {
  if (!Number.isFinite(totalMinutes)) return INVALID_NUMBER_DASH
  const minutes = Math.max(0, Math.round(totalMinutes))
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  // The padding is written by the formatter, not by `padStart`: a single Arabic-Indic digit padded
  // with `'0'` read "١٢:0٥", one figure in two numbering systems.
  const mm = formatNumber(m, locale, { minimumIntegerDigits: 2, useGrouping: false }, numerals)
  return `${formatNumber(h, locale, undefined, numerals)}:${mm}`
}

/**
 * Formats a tracked duration as words in the reader's language: "1 hour 30 minutes" in English,
 * "ساعة و30 دقيقة" in Arabic, with the locale's own plural forms (دقيقة, دقيقتان, دقائق). Whole
 * minutes, rounded down like `formatTracked`; a non-finite or empty duration is zero minutes.
 * Digits follow the stored numeral preference. `style` picks the unit width: 'narrow' is the badge
 * form ("1h 30m" in English, "1 س و30 د" in Arabic).
 */
export function formatTrackedDuration(
  ms: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
  style: 'long' | 'short' | 'narrow' = 'long',
): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 60_000) : 0
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  const tag = withNumberingSystem(locale, numerals)
  const unit = (value: number, name: 'hour' | 'minute') =>
    new Intl.NumberFormat(tag, { style: 'unit', unit: name, unitDisplay: style }).format(value)
  const parts: string[] = []
  if (hours > 0) parts.push(unit(hours, 'hour'))
  if (minutes > 0 || parts.length === 0) parts.push(unit(minutes, 'minute'))
  return new Intl.ListFormat(locale, { type: 'unit', style }).format(parts)
}

/** Calendar fields a caller can name; naming one means the caller is choosing the shape. */
const DATE_FIELDS = ['year', 'month', 'day', 'weekday', 'era'] as const

/**
 * Formats a date for headers, Gregorian, locale month names.
 *
 * `dateStyle` is a whole-date preset and Intl refuses it next to year/month/day, so a caller
 * that passes a style replaces the defaults instead of being merged with them. Call sites use
 * `dateStyle` for short dates; without this the constructor throws and takes the screen down.
 *
 * The same holds for a caller that names a calendar field: `{ day: 'numeric' }` used to merge over
 * the whole-date default and render "December 5, 2026" in a month cell that has room for "5", and
 * `{ weekday: 'short' }` rendered the weekday beside the whole date. Naming a field replaces the
 * default, which is what the caller asked for; passing no field keeps the whole-date default.
 */
export function formatDate(
  date: Date,
  locale: string,
  options?: Intl.DateTimeFormatOptions,
  numerals?: NumeralPreference | string | null,
): string {
  const namesField = options !== undefined && DATE_FIELDS.some((field) => field in options)
  const base: Intl.DateTimeFormatOptions =
    options?.dateStyle || namesField ? {} : { year: 'numeric', month: 'long', day: 'numeric' }
  return new Intl.DateTimeFormat(withNumberingSystem(locale, numerals), {
    ...base,
    ...options,
  }).format(date)
}

/**
 * A wall-clock time from minutes since midnight: 555 -> "09:15", and "٠٩:١٥" for a reader whose
 * numerals are Arabic-Indic.
 *
 * A clock time is a quantity (spec 13.11), so its digits follow the stored preference. Every clock
 * in the app used to be built at its own call site as
 * `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, which writes Latin digits in every
 * locale and pads a single Arabic-Indic digit with a Western zero ("١٢:0٥"). This is the one clock
 * the surfaces share, so the digits, and the padding, come from one place.
 *
 * `minute` is a minute of the day and a value past the end of it reads as the end of it: a block
 * that ends at 24:00 must not roll over to 00:00 and read as the start of the same day.
 *
 * A 12-hour clock that has always read `9:30` passes `{ padHours: false }`: it keeps its shape and
 * still takes the reader's digits, the same way a countdown keeps `m:ss` through `formatElapsed`.
 */
export function formatClockMinute(
  minute: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
  options?: { padHours?: boolean },
): string {
  if (!Number.isFinite(minute)) return INVALID_NUMBER_DASH
  const clamped = Math.min(24 * 60, Math.max(0, Math.floor(minute)))
  const hourPart =
    options?.padHours === false
      ? formatNumber(Math.floor(clamped / 60), locale, { useGrouping: false }, numerals)
      : clockPart(Math.floor(clamped / 60), locale, numerals)
  return `${hourPart}:${clockPart(clamped % 60, locale, numerals)}`
}

/**
 * An elapsed time as a timer reads it: `mm:ss` under an hour, `h:mm:ss` past it.
 *
 * A timer is a quantity too, so a 25-minute block reads "٢٥:٠٠" for an Arabic-Indic reader rather
 * than "25:00" beside Arabic-Indic everywhere else on the screen. It is not a time of day: the
 * minutes are not clamped at 24 hours, and nothing here names a zone.
 *
 * A countdown that has always read `m:ss` - an exam header, a media stamp - passes
 * `{ padMinutes: false }`: it keeps its shape and still takes the reader's digits.
 */
export function formatElapsed(
  seconds: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
  options?: { padMinutes?: boolean },
): string {
  if (!Number.isFinite(seconds)) return INVALID_NUMBER_DASH
  const total = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = hours > 0 ? Math.floor((total % 3600) / 60) : Math.floor(total / 60)
  const rest = total % 60
  const minutePart =
    options?.padMinutes === false
      ? formatNumber(minutes, locale, { useGrouping: false }, numerals)
      : clockPart(minutes, locale, numerals)
  const tail = `${minutePart}:${clockPart(rest, locale, numerals)}`
  return hours > 0 ? `${formatNumber(hours, locale, undefined, numerals)}:${tail}` : tail
}

/** Two digits, in the reader's numbering system: 5 -> "05" / "٠٥". */
function clockPart(
  value: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string {
  return formatNumber(value, locale, { minimumIntegerDigits: 2, useGrouping: false }, numerals)
}

/** Formats a wall-clock time (HH:MM by default); a `timeStyle` preset replaces the defaults. */
export function formatTime(
  date: Date,
  locale: string,
  options?: Intl.DateTimeFormatOptions,
  numerals?: NumeralPreference | string | null,
): string {
  const base: Intl.DateTimeFormatOptions = options?.timeStyle
    ? {}
    : { hour: '2-digit', minute: '2-digit' }
  return new Intl.DateTimeFormat(withNumberingSystem(locale, numerals), {
    ...base,
    ...options,
  }).format(date)
}
