/**
 * Learning HUB: numerals inside an exam (ARE-065, with ARE-016).
 *
 * The rule that matters for grading: stored and graded values are Western
 * digits, always. Everything here is a display transform applied at render time.
 * A regional sitting can pin one digit family for the whole exam through the
 * profile, and that pin beats the learner's own setting (rule 1).
 */
import { toDisplayNumerals, toWesternNumerals } from '../i18n/direction-rules'
import {
  type NumeralPreference,
  type NumberingSystem,
  resolveNumberingSystem,
} from '../i18n/format-options'

/** CLDR's Arabic-Indic separators (rule 3). */
const ARABIC_GROUP = '\u066c'
const ARABIC_DECIMAL = '\u066b'

export interface ExamNumeralConfig {
  /** Set when the sitting fixes a digit family for everyone (rule 1). */
  profileOverride?: NumeralPreference | string | null
  /** The learner's own setting (LAN-006). */
  userPreference?: NumeralPreference | string | null
  /** Locale used only when neither of the above says anything. */
  locale?: string
}

/**
 * Which digit family this exam renders in (rule 1): the profile's pin first,
 * then the learner's preference, then the locale's own default. The stored value
 * never depends on this.
 */
export function resolveExamNumerals(config: ExamNumeralConfig = {}): NumberingSystem {
  if (config.profileOverride === 'latn' || config.profileOverride === 'arab') {
    return config.profileOverride
  }
  return resolveNumberingSystem(config.locale ?? 'en', config.userPreference ?? null)
}

export interface ExamNumberOptions {
  /** Fixed decimal places, as a score may need. Omitted means the value's own. */
  decimals?: number
}

/**
 * A number as the exam shows it (rules 2 and 3). Grouping uses the separator of
 * the chosen family: a comma and a full stop for Western digits, U+066C and
 * U+066B for Arabic-Indic ones.
 */
export function formatExamNumber(
  value: number,
  system: NumberingSystem,
  options: ExamNumberOptions = {},
): string {
  const safe = Number.isFinite(value) ? value : 0
  const text = options.decimals === undefined ? String(safe) : safe.toFixed(options.decimals)
  const negative = text.startsWith('-')
  const body = negative ? text.slice(1) : text
  const [integerPart, fractionPart] = body.split('.')
  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const western = fractionPart === undefined ? grouped : `${grouped}.${fractionPart}`
  if (system === 'latn') return negative ? `-${western}` : western
  const arabicSeparators = western.replace(/,/g, ARABIC_GROUP).replace(/\./g, ARABIC_DECIMAL)
  return (negative ? '-' : '') + toDisplayNumerals(arabicSeparators, 'arab')
}

/**
 * Digits already embedded in a label, such as a question number, a timer or an
 * option marker, converted for display (rule 4). Group and decimal separators
 * between digits follow the same family rule.
 */
export function displayExamDigits(text: string, system: NumberingSystem): string {
  if (system === 'latn') return text
  const separated = text
    .replace(/(?<=\d),(?=\d{3}\b)/g, ARABIC_GROUP)
    .replace(/(?<=\d)\.(?=\d)/g, ARABIC_DECIMAL)
  return toDisplayNumerals(separated, 'arab')
}

/**
 * The value to store or grade, from whatever the learner typed (rule 2). Western
 * digits in, Western digits out: the Arabic forms are display only.
 */
export function storedExamNumber(text: string): string {
  return toWesternNumerals(text.trim())
    .replace(new RegExp(ARABIC_DECIMAL, 'g'), '.')
    .replace(new RegExp(ARABIC_GROUP, 'g'), '')
}
