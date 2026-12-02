/** Learning HUB: compact numbers, 1.2K / 1.2 ألف (FMT-002). */
import { withNumberingSystem, type NumeralPreference } from './format-options'

function compact(
  value: number,
  locale: string,
  display: 'short' | 'long',
  numerals?: NumeralPreference | string | null,
): string {
  return new Intl.NumberFormat(withNumberingSystem(locale, numerals), {
    notation: 'compact',
    compactDisplay: display,
    maximumFractionDigits: 1,
  }).format(value)
}

/**
 * Short compact form ("1.2K", "1.2 ألف"). FMT-002 rule 1: the unit comes from
 * CLDR data, never from concatenating a number with a hardcoded noun, so the
 * Arabic form inflects with the value ("3 آلاف" but "11 ألف").
 */
export function formatCompact(
  value: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string {
  return compact(value, locale, 'short', numerals)
}

/**
 * Long compact form ("3 thousand", "3 آلاف"). Same CLDR source with
 * `compactDisplay: 'long'`; Arabic long forms inflect by plural category
 * ("3 آلاف", "3 ملايين"), which is why this cannot be built by hand (FMT-002).
 */
export function formatCompactLong(
  value: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string {
  return compact(value, locale, 'long', numerals)
}
