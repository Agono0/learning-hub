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
  const mm = formatNumber(m, locale, undefined, numerals).padStart(2, '0')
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
