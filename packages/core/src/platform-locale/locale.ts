/**
 * @file locale.ts
 * @description Locale detection, calendars, week start and digit rendering (spec 25, PLAT-281,
 * PLAT-282, PLAT-283, PLAT-668).
 *
 * Pure, no I/O. Language follows the device setting by default; an in-app override per device
 * wins when set (PLAT-281 rule 1). Region formats follow the device region, independent of
 * language (rule 2). An unshipped language falls back to English with no mixed screens
 * (rule 4).
 */

export const FALLBACK_LANGUAGE = 'en'

/** Pick the active language: the per-device override wins; unshipped languages fall back (PLAT-281). */
export function resolveLanguage(
  deviceLanguage: string,
  override: string | null | undefined,
  shipped: readonly string[],
): string {
  const wanted = override ?? deviceLanguage
  const base = wanted.split(/[-_]/)[0]?.toLowerCase() ?? ''
  if (shipped.includes(wanted)) return wanted
  if (shipped.includes(base)) return base
  return FALLBACK_LANGUAGE
}

/**
 * Week start by device region (PLAT-282 rule 2): Saturday in Egypt and much of the Arab world,
 * Sunday in the US and a few others, Monday elsewhere. Never hard-coded to one (PLAT-668 rule 1).
 */
export type WeekStartDay = 0 | 1 | 6

const SATURDAY_START = new Set([
  'EG',
  'SA',
  'AE',
  'BH',
  'IQ',
  'JO',
  'KW',
  'LY',
  'OM',
  'PS',
  'QA',
  'SD',
  'SY',
  'YE',
  'DZ',
])
const SUNDAY_START = new Set(['US', 'CA', 'BR', 'MX', 'JP', 'CN', 'IL', 'ZA', 'PH', 'IN'])

export function weekStartDay(region: string | null | undefined): WeekStartDay {
  const r = region?.toUpperCase()
  if (r && SATURDAY_START.has(r)) return 6
  if (r && SUNDAY_START.has(r)) return 0
  return 1
}

/** The storage and sync calendar is always Gregorian; display may convert (PLAT-282 rule 1). */
export function storageCalendar(): 'gregory' {
  return 'gregory'
}

const ARABIC_INDIC_ZERO = 0x0660
const EXT_ARABIC_INDIC_ZERO = 0x06f0

/**
 * Normalize user-typed digits from Arabic-Indic and Extended Arabic-Indic into ASCII before
 * validation (PLAT-283 rule 3). Non-digit characters pass through.
 */
export function normalizeDigits(input: string): string {
  let out = ''
  for (const ch of input) {
    const code = ch.codePointAt(0) ?? 0
    if (code >= ARABIC_INDIC_ZERO && code <= ARABIC_INDIC_ZERO + 9) {
      out += String(code - ARABIC_INDIC_ZERO)
    } else if (code >= EXT_ARABIC_INDIC_ZERO && code <= EXT_ARABIC_INDIC_ZERO + 9) {
      out += String(code - EXT_ARABIC_INDIC_ZERO)
    } else {
      out += ch
    }
  }
  return out
}

/**
 * What renders in ASCII digits even inside an Arabic UI: codes, identifiers and protocol values
 * (PLAT-283 rule 2). Counts, dates and durations localize (rule 1).
 */
export type NumericUse = 'code' | 'identifier' | 'count' | 'date' | 'duration'

export function usesAsciiDigits(use: NumericUse): boolean {
  return use === 'code' || use === 'identifier'
}
