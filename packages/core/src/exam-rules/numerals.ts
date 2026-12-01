/**
 * Learning HUB: numerals inside exams (ARE-065). Stored and graded values
 * stay Western digits. Display converts to the profile's explicit choice or
 * the user's setting, with the CLDR separators for Arabic-Indic digits.
 */

export type NumeralSystem = 'western' | 'arabic-indic'

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩'
const EXT_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹'

export const ARABIC_DECIMAL = '٫' // U+066B
export const ARABIC_THOUSANDS = '٬' // U+066C

/** The profile can force a system for the whole sitting; otherwise the user setting wins. */
export function resolveNumeralSystem(
  profileOverride: NumeralSystem | null | undefined,
  userSetting: NumeralSystem,
): NumeralSystem {
  return profileOverride ?? userSetting
}

export function toArabicIndic(text: string): string {
  return text.replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)]!)
}

export function toWestern(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(EXT_ARABIC_INDIC.indexOf(d)))
}

export interface NumberFormat {
  system: NumeralSystem
  /** Fraction digits to show; omitted keeps the value as is. */
  decimals?: number
  grouping?: boolean
}

/** Formats a finite number for display. Western output uses "." and ",". */
export function formatExamNumber(value: number, fmt: NumberFormat): string {
  if (!Number.isFinite(value)) return ''
  const fixed =
    fmt.decimals === undefined ? String(Math.abs(value)) : Math.abs(value).toFixed(fmt.decimals)
  const [int = '0', frac] = fixed.split('.')
  const grouped = fmt.grouping ? int.replace(/\B(?=(\d{3})+(?!\d))/g, '\u0000') : int
  const sign = value < 0 && Number(fixed) !== 0 ? '-' : ''
  if (fmt.system === 'western') {
    return sign + grouped.replace(/\u0000/g, ',') + (frac ? '.' + frac : '')
  }
  return (
    sign +
    toArabicIndic(grouped).replace(/\u0000/g, ARABIC_THOUSANDS) +
    (frac ? ARABIC_DECIMAL + toArabicIndic(frac) : '')
  )
}

/**
 * Reads learner input in either digit family back to a Western string, so a
 * typed ٣٫٥ and 3.5 grade the same (ARE-016). Returns null when the text is
 * not a plain number.
 */
export function parseExamNumber(input: string): number | null {
  const text = toWestern(input.trim())
    .replace(new RegExp(ARABIC_THOUSANDS, 'g'), '')
    .replace(new RegExp(ARABIC_DECIMAL, 'g'), '.')
    .replace(/,(?=\d{3}(\D|$))/g, '')
    .replace(/٬/g, '')
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null
  return Number(text)
}

/** Bidi classes that matter for numbers in Arabic text. */
export function digitBidiClass(ch: string): 'EN' | 'AN' | null {
  if (/[0-9]/.test(ch)) return 'EN'
  if (/[٠-٩٫٬]/.test(ch)) return 'AN'
  return null
}

const LRI = '\u2066'
const PDI = '\u2069'

/**
 * Wraps each number run in a left-to-right isolate so a score reads in the
 * right order inside an RTL sentence, in both digit families.
 */
export function isolateNumbers(text: string): string {
  return text.replace(/[0-9٠-٩][0-9٠-٩.,٫٬]*[0-9٠-٩]|[0-9٠-٩]/g, (m) => LRI + m + PDI)
}
