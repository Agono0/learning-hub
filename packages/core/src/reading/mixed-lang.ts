/**
 * Mixed language documents (spec 18/37 VRT-005).
 *
 * A page can hold Arabic and English in the same paragraph. Each paragraph gets a tag so search folds with the right
 * rules, listening picks a voice that exists, and hyphenation uses the right language. The rule that matters most is
 * the last one: a paragraph the detector cannot place gets no tag at all, because a guess would make an Arabic
 * paragraph hyphenate as English and read aloud in a voice that does not pronounce it.
 */

import { normalizeArabic } from '../i18n/arabic-text'

export type ScriptKind = 'arabic' | 'hebrew' | 'latin' | null

/** Letters that mark Persian and Urdu beyond Arabic: peh, tcheh, jeh, gaf and the Urdu retroflex set. */
const PERSIAN_MARKERS = /[\u067e\u0686\u0698\u06af]/
const URDU_MARKERS = /[\u0679\u0688\u0691\u06ba\u06d2\u06be\u06c1]/

function scriptOf(ch: string): ScriptKind {
  const code = ch.codePointAt(0) ?? 0
  if ((code >= 0x0600 && code <= 0x06ff) || (code >= 0x0750 && code <= 0x077f)) return 'arabic'
  if (code >= 0x0590 && code <= 0x05ff) return 'hebrew'
  if (/\p{Script=Latin}/u.test(ch)) return 'latin'
  return null
}

/** The script a paragraph is mostly written in, or null when no script reaches the majority. */
export function scriptShare(text: string): { script: ScriptKind; share: number } {
  const counts = { arabic: 0, hebrew: 0, latin: 0 }
  let letters = 0
  for (const ch of text) {
    const script = scriptOf(ch)
    if (script === null) continue
    counts[script] += 1
    letters += 1
  }
  if (letters === 0) return { script: null, share: 0 }
  let best: Exclude<ScriptKind, null> = 'latin'
  for (const key of ['arabic', 'hebrew', 'latin'] as const)
    if (counts[key] > counts[best]) best = key
  return { script: best, share: counts[best] / letters }
}

export const MAJORITY_SHARE = 0.6

/**
 * The language tag for a paragraph, or null. Arabic script is split further by the letters Persian and Urdu add, so
 * a Persian paragraph is not folded and spoken as Arabic.
 */
export function detectLanguage(text: string): string | null {
  const { script, share } = scriptShare(text)
  if (script === null || share < MAJORITY_SHARE) return null
  if (script === 'hebrew') return 'he'
  if (script === 'latin') return 'en'
  if (URDU_MARKERS.test(text)) return 'ur'
  if (PERSIAN_MARKERS.test(text)) return 'fa'
  return 'ar'
}

/** A reader's own tag wins over the detector, including when it names a language the detector cannot see. */
export function languageFor(text: string, override?: string | null): string | null {
  if (override !== undefined && override !== null && override !== '') return override
  return detectLanguage(text)
}

/**
 * The installed voice for a language, or null. A missing voice is reported as missing; substituting the default voice
 * would read Arabic with an English one, which sounds like a fault in the book.
 */
export function voiceFor(tag: string | null, installed: readonly string[]): string | null {
  if (tag === null) return null
  const primary = tag.toLowerCase().split('-')[0]!
  const exact = installed.find((voice) => voice.toLowerCase() === tag.toLowerCase())
  if (exact) return exact
  return installed.find((voice) => voice.toLowerCase().split(/[-_]/)[0] === primary) ?? null
}

/** Search folds with the paragraph's own rules: Arabic folding for Arabic script, case folding for Latin. */
export function foldForSpan(text: string, tag: string | null): string {
  const primary = tag?.toLowerCase().split('-')[0] ?? ''
  if (primary === 'ar' || primary === 'fa' || primary === 'ur') return normalizeArabic(text)
  if (primary === 'en') return text.toLowerCase()
  return text.replace(/\s+/g, ' ').trim()
}

/** Hyphenation runs in the paragraph's language, and a paragraph with no tag gets none rather than English's. */
export function hyphenationFor(tag: string | null, supported: readonly string[]): string | null {
  if (tag === null) return null
  const primary = tag.toLowerCase().split('-')[0]!
  return supported.includes(primary) ? primary : null
}

export interface LanguageSpan {
  text: string
  start: number
  tag: string | null
}

/** Every paragraph tagged, with the untagged ones present and null rather than quietly labelled English. */
export function tagParagraphs(
  text: string,
  overrides: ReadonlyMap<number, string> = new Map(),
): LanguageSpan[] {
  const spans: LanguageSpan[] = []
  let start = 0
  let index = 0
  for (const line of text.split('\n')) {
    spans.push({ text: line, start, tag: languageFor(line, overrides.get(index) ?? null) })
    start += line.length + 1
    index += 1
  }
  return spans
}
