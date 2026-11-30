/**
 * Learning HUB: numeral preference (LAN-006).
 *
 * `auto` and `latn` both render Western digits, which is the behavior the app
 * shipped with (spec 13.11: digits in UI chrome stay Latin). `arab` renders
 * Arabic-Indic digits. Formatters that receive no preference keep their
 * existing output byte for byte.
 */

export const NUMERAL_PREFERENCES = ['auto', 'latn', 'arab'] as const
export type NumeralPreference = (typeof NUMERAL_PREFERENCES)[number]

export type NumberingSystem = 'latn' | 'arab'

/** True when the value is one of the three registry options. */
export function isNumeralPreference(value: unknown): value is NumeralPreference {
  return typeof value === 'string' && (NUMERAL_PREFERENCES as readonly string[]).includes(value)
}

/** Resolves the preference to an Intl numbering system. Unknown values mean latn. */
export function resolveNumberingSystem(
  _locale: string,
  preference?: NumeralPreference | string | null,
): NumberingSystem {
  return preference === 'arab' ? 'arab' : 'latn'
}

/** Appends the numbering-system extension used by every core formatter. */
export function withNumberingSystem(
  locale: string,
  preference?: NumeralPreference | string | null,
): string {
  return `${locale}-u-nu-${resolveNumberingSystem(locale, preference)}`
}
