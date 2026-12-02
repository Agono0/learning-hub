/** Learning HUB: compact numbers, 1.2K / 1.2 ألف (FMT-002). */
import { withNumberingSystem, type NumeralPreference } from './format-options'

export function formatCompact(
  value: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string {
  return new Intl.NumberFormat(withNumberingSystem(locale, numerals), {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(value)
}
