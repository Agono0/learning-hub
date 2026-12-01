/**
 * @file index.ts
 * @description RTL and locale edge rules (spec 25, PLAT-522..529).
 *
 * Pure, no I/O. User-generated numbers keep their entered digits; shaping is display-only
 * (PLAT-523 rule 1); codes and IDs always use Latin digits (rule 3); stored dates stay
 * ISO Gregorian (PLAT-527 rule 2); normalization never alters stored content
 * (PLAT-528 rule 3).
 */

/** Every screen mirrors in RTL; media content keeps its own direction, only chrome mirrors (PLAT-522). */
export function chromeMirrorsInRtl(): true {
  return true
}

export function mediaContentMirrors(): false {
  return false
}

/** The RTL audit runs per release on Arabic as the reference locale (PLAT-522 rule 4). */
export const RTL_AUDIT_REFERENCE_LOCALE = 'ar'

/** Codes, IDs and pairing strings always render Latin digits (PLAT-523 rule 3). */
export type DigitContext = 'user-content' | 'ui-counter' | 'code-or-id'

export function digitsFor(context: DigitContext, localeNumerals: string): string {
  if (context === 'code-or-id') return 'latin'
  if (context === 'ui-counter') return localeNumerals
  return 'as-entered'
}

/** Missing strings fall back to English; raw keys never ship (PLAT-524 rules 1-2). */
export function missingStringFallback(): 'english' {
  return 'english'
}

export function rawKeysShip(): false {
  return false
}

/** Mixed-language UI from partial translations is release-blocking (PLAT-524 rule 4). */
export function partialTranslationReleaseBlocker(): true {
  return true
}

/** Locale changes apply live without losing navigation state (PLAT-525 rules 1-2). */
export function localeChangeRequiresRestart(): false {
  return false
}

export function localeChangeLosesNavigationState(): false {
  return false
}

/** Stored dates stay ISO Gregorian; calendar systems are display-only (PLAT-527 rule 2). */
export function storedDateFormat(): 'iso-gregorian' {
  return 'iso-gregorian'
}

/** Week start and weekend days follow the locale, including in pickers (PLAT-527 rule 3). */
export function weekStartSource(): 'locale' {
  return 'locale'
}

/** Search normalization covers diacritics and alef forms, indexes and queries only (PLAT-528). */
export const ARABIC_NORMALIZATION = ['diacritics', 'alef-forms'] as const

export function normalizationAltersStoredContent(): false {
  return false
}

/** Foreign number formats parse leniently and store canonically (PLAT-529 rule 4). */
export function parseLocaleNumber(input: string): number | null {
  const digits = input.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  const noGrouping = digits.replace(/[\u066c\s]/g, '')
  const canonical = noGrouping.includes('.')
    ? noGrouping.replace(/[\u066b,]/g, '')
    : noGrouping.replace(/[\u066b,]/g, '.')
  const value = Number(canonical)
  return Number.isFinite(value) && canonical.trim() !== '' ? value : null
}
