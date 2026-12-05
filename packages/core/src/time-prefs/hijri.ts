/**
 * Hijri secondary date display (CAL-003).
 *
 * Display only. Stored dates stay Gregorian `YYYY-MM-DD`; the Hijri label is
 * computed at render and toggling the setting never writes a row. All
 * calendar arithmetic is the platform's (`Intl.DateTimeFormat` with a
 * calendar extension), never hand-rolled here, and month names come from
 * CLDR through `Intl`, never from a list in this repo.
 *
 * Variants (the UI names the variant it uses):
 * - `umalqura` (default): the Umm al-Qura table used in Saudi Arabia.
 * - `civil`: tabular, Friday epoch.
 * - `tbla`: tabular, Thursday epoch.
 * Sighting-based observance can differ from any of them by a day, and the
 * settings copy says so.
 */
import { parseDayKey } from './zone'

export const HIJRI_VARIANTS = ['off', 'umalqura', 'civil', 'tbla'] as const
export type HijriVariant = (typeof HIJRI_VARIANTS)[number]

export function isHijriVariant(v: unknown): v is HijriVariant {
  return typeof v === 'string' && (HIJRI_VARIANTS as readonly string[]).includes(v)
}

/** The Unicode calendar id for a variant, or null for `off`. */
export function hijriCalendarId(variant: HijriVariant): string | null {
  switch (variant) {
    case 'umalqura':
      return 'islamic-umalqura'
    case 'civil':
      return 'islamic-civil'
    case 'tbla':
      return 'islamic-tbla'
    case 'off':
      return null
  }
}

/**
 * The older `language.calendar` setting held `gregorian` or `hijri`. It maps
 * to the new variant so nobody loses a choice: `hijri` becomes `umalqura`.
 * The new `calendar.hijri` value wins when both are set.
 */
export function hijriVariantFromLegacy(legacy: unknown): HijriVariant {
  return legacy === 'hijri' ? 'umalqura' : 'off'
}

export interface HijriDate {
  year: number
  /** 1 to 12 */
  month: number
  day: number
  /** The month name in the requested locale, from CLDR. */
  monthName: string
}

/** True when this runtime can format the calendar (some builds lack tabular ones). */
export function supportsHijriVariant(variant: HijriVariant): boolean {
  const id = hijriCalendarId(variant)
  if (!id) return false
  try {
    const resolved = new Intl.DateTimeFormat('en-u-ca-' + id).resolvedOptions().calendar
    return resolved === id
  } catch {
    return false
  }
}

/** The Hijri date of a Gregorian day key, or null for `off`, a bad key or no support. */
export function hijriDateOf(
  dayKey: string,
  variant: HijriVariant,
  locale = 'en',
): HijriDate | null {
  const id = hijriCalendarId(variant)
  const p = parseDayKey(dayKey)
  if (!id || !p || !supportsHijriVariant(variant)) return null
  // Noon UTC keeps the Gregorian date stable in every zone; the day key is a date, not an instant.
  const at = new Date(Date.UTC(p.year, p.month - 1, p.day, 12))
  const parts = new Intl.DateTimeFormat(`${locale}-u-ca-${id}-nu-latn`, {
    calendar: id,
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(at)
  const num = (t: string): number => Number(parts.find((x) => x.type === t)?.value)
  const month = num('month')
  const names = new Intl.DateTimeFormat(`${locale}-u-ca-${id}`, {
    calendar: id,
    timeZone: 'UTC',
    month: 'long',
  }).formatToParts(at)
  return {
    year: num('year'),
    month,
    day: num('day'),
    monthName: names.find((x) => x.type === 'month')?.value ?? String(month),
  }
}

export type HijriLabelStyle = 'short' | 'long'

/**
 * The text shown beside a Gregorian date, such as "14 Rajab 1448" or, in an
 * Arabic UI, the Arabic month name. Null when the display is off. `numerals`
 * follows the user's numeral choice (LAN-006) instead of the locale default.
 */
export function hijriLabel(
  dayKey: string,
  variant: HijriVariant,
  locale = 'en',
  style: HijriLabelStyle = 'long',
  numerals: 'latn' | 'arab' | 'locale' = 'locale',
): string | null {
  const id = hijriCalendarId(variant)
  const p = parseDayKey(dayKey)
  if (!id || !p || !supportsHijriVariant(variant)) return null
  const at = new Date(Date.UTC(p.year, p.month - 1, p.day, 12))
  const nu = numerals === 'locale' ? '' : `-nu-${numerals}`
  return new Intl.DateTimeFormat(`${locale}-u-ca-${id}${nu}`, {
    calendar: id,
    timeZone: 'UTC',
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
  }).format(at)
}

/** Gregorian and Hijri together, for date pickers and exam labels. */
export function dualDateLabel(
  dayKey: string,
  variant: HijriVariant,
  locale = 'en',
): { gregorian: string; hijri: string | null } {
  const p = parseDayKey(dayKey)
  const gregorian = p
    ? new Intl.DateTimeFormat(locale, {
        calendar: 'gregory',
        timeZone: 'UTC',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(Date.UTC(p.year, p.month - 1, p.day, 12)))
    : dayKey
  return { gregorian, hijri: hijriLabel(dayKey, variant, locale) }
}
