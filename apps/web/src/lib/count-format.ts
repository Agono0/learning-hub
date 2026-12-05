/**
 * Counts that reach a reader.
 *
 * Two rules this module exists to keep:
 *
 * 1. A count handed to the translator is a number, never a string. An ICU plural chooses its
 *    form from the numeric value, so `String(3)` matches no plural category at all and the
 *    sentence falls back to the raw text. That matters most in Arabic, which has a dual and a
 *    plural-of-plural English never exercises: `{n} lessons` in English reads as "1 lessons",
 *    and the Arabic equivalent silently loses its dual.
 * 2. A count assembled outside a catalog still gets the reader's numerals and the reader's
 *    plural category, instead of an English sentence with a number dropped into it.
 */

import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { currentLocale, currentNumerals } from './format'

/** The numeric form of a count, for a catalog placeholder. */
export function countParam(value: number | null | undefined): number {
  if (value === null || value === undefined || !Number.isFinite(value)) return 0
  return Math.trunc(value)
}

/**
 * The count in the reader's numerals.
 *
 * The locale is the caller's — a count can be rendered for a reader other than the one whose
 * setting is loaded — while the numerals come from the reader's own preference, exactly as
 * `formatAppNumber` does. Core's `formatNumber` takes both, so this module keeps its locale
 * argument instead of reaching for the ambient one (`scripts/check-numbers` forbids a direct
 * `Intl.NumberFormat` here for that reason).
 */
export function formatCount(locale: string | undefined, value: number): string {
  try {
    return formatNumber(countParam(value), locale || currentLocale(), undefined, currentNumerals())
  } catch {
    return String(countParam(value))
  }
}

/** The reader's plural category for a count: one, two, few, many, other. */
export function pluralCategory(locale: string | undefined, value: number): Intl.LDMLPluralRule {
  try {
    return new Intl.PluralRules(locale || undefined).select(countParam(value))
  } catch {
    return 'other'
  }
}

/**
 * A label built outside a catalog: `forms` gives the categories the language distinguishes and
 * must carry `other`. A category the caller did not supply falls back to `other`, so a language
 * with a dual never gets an empty string where a word should be.
 */
export function countLabel(
  locale: string | undefined,
  value: number,
  forms: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string },
): string {
  const category = pluralCategory(locale, value)
  const template = forms[category] ?? forms.other
  return template.replace('{count}', formatCount(locale, value))
}
