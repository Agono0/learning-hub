/**
 * Learning HUB: one Arabic text normalizer for matching (ARB-001), the index
 * map that keeps highlights on the right letters (ARB-002) and the three
 * typed-answer strictness levels (ARB-003).
 *
 * Everything here derives a key for comparing. It never changes stored or
 * displayed text: callers keep the original string and use the folded form
 * only to match (ARB-001 rule 6).
 */

/** Tashkeel: tanween, harakat, shadda, sukun, then the superscript alef. */
const MARK_FIRST = 0x064b
const MARK_LAST = 0x065f
const SUPERSCRIPT_ALEF = 0x0670
const TATWEEL = 0x0640

const ALEF_VARIANTS = new Set(['أ', 'إ', 'آ', 'ٱ'])
/** Hamza carried on waw or ya, folded only at the hamza level (ARB-003 rule 3). */
const HAMZA_CARRIERS: Record<string, string> = { ؤ: 'و', ئ: 'ي' }

export interface ArabicNormalizeOptions {
  /** Alef with hamza, madda or wasla folds to bare alef. Default true. */
  foldAlef?: boolean
  /** Alef maqsura folds to ya. Default true. */
  foldYa?: boolean
  /** Ta marbuta folds to ha. Default false because it changes meaning. */
  foldTaMarbuta?: boolean
  /** Hamza on waw and ya folds to the bare letter. Default false. */
  foldHamzaCarriers?: boolean
  /** Tashkeel is dropped. Default true. */
  stripMarks?: boolean
  /** Tatweel (kashida) is dropped. Default true. */
  stripTatweel?: boolean
  /** Arabic-Indic and Eastern Arabic-Indic digits become Western. Default true. */
  mapDigits?: boolean
  /** Latin letters are lowercased. Default true. */
  lowercase?: boolean
}

/** The defaults ARB-001 states. Ta marbuta stays distinct. */
export const ARABIC_DEFAULTS: Required<ArabicNormalizeOptions> = {
  foldAlef: true,
  foldYa: true,
  foldTaMarbuta: false,
  foldHamzaCarriers: false,
  stripMarks: true,
  stripTatweel: true,
  mapDigits: true,
  lowercase: true,
}

/** True for a tashkeel mark (not tatweel). */
export function isArabicMark(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return (code >= MARK_FIRST && code <= MARK_LAST) || code === SUPERSCRIPT_ALEF
}

function isTatweel(ch: string): boolean {
  return ch.codePointAt(0) === TATWEEL
}

/** Western digit for an Arabic-Indic or Eastern Arabic-Indic digit, else null. */
export function westernDigit(ch: string): string | null {
  const code = ch.codePointAt(0) ?? 0
  if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660)
  if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0)
  return null
}

export interface FoldedArabic {
  /** The folded key. */
  text: string
  /** For each UTF-16 unit of `text`, the index of the original unit it came from. */
  map: number[]
}

/**
 * Folds `input` and records where every folded unit came from, so a hit found
 * in the folded text can be shown on the original (ARB-002 rule 1).
 */
export function foldArabicWithMap(
  input: string,
  options: ArabicNormalizeOptions = {},
): FoldedArabic {
  const o = { ...ARABIC_DEFAULTS, ...options }
  let text = ''
  const map: number[] = []
  const push = (value: string, index: number) => {
    for (const unit of value) {
      text += unit
      for (let i = 0; i < unit.length; i += 1) map.push(index)
    }
  }
  let pendingSpace = -1
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]!
    if (/\s/.test(ch)) {
      if (text.length > 0 && pendingSpace < 0) pendingSpace = i
      continue
    }
    if (pendingSpace >= 0) {
      push(' ', pendingSpace)
      pendingSpace = -1
    }
    if (o.stripMarks && isArabicMark(ch)) continue
    if (o.stripTatweel && isTatweel(ch)) continue
    if (o.mapDigits) {
      const digit = westernDigit(ch)
      if (digit !== null) {
        push(digit, i)
        continue
      }
    }
    if (o.foldAlef && ALEF_VARIANTS.has(ch)) {
      push('ا', i)
      continue
    }
    if (o.foldYa && ch === 'ى') {
      push('ي', i)
      continue
    }
    if (o.foldTaMarbuta && ch === 'ة') {
      push('ه', i)
      continue
    }
    if (o.foldHamzaCarriers && HAMZA_CARRIERS[ch]) {
      push(HAMZA_CARRIERS[ch]!, i)
      continue
    }
    push(o.lowercase ? ch.toLowerCase() : ch, i)
  }
  return { text, map }
}

/** The folded key for `input` (ARB-001). */
export function normalizeArabic(input: string, options: ArabicNormalizeOptions = {}): string {
  return foldArabicWithMap(input, options).text
}

/** True when both strings fold to the same key under the same options. */
export function arabicEquals(a: string, b: string, options: ArabicNormalizeOptions = {}): boolean {
  return normalizeArabic(a, options) === normalizeArabic(b, options)
}

/**
 * Turns a match found in the folded text, `[start, end)`, into the range of
 * the original string to highlight (ARB-002). The range starts on the first
 * matched letter and ends after that letter's own marks, so a highlight never
 * splits a base letter from its diacritics (rule 3). Marks and tatweel that
 * sit between matched letters are inside the range because they sit between
 * its ends; a tatweel after the last letter is left out.
 */
export function highlightRange(
  original: string,
  folded: FoldedArabic,
  start: number,
  end: number,
): { start: number; end: number } | null {
  if (start < 0 || end > folded.text.length || start >= end) return null
  const from = folded.map[start]!
  let to = folded.map[end - 1]! + 1
  while (to < original.length && isArabicMark(original[to]!)) to += 1
  return { start: from, end: to }
}

/** Finds `query` in `haystack` under the folds; returns the original range or null. */
export function findArabic(
  haystack: string,
  query: string,
  options: ArabicNormalizeOptions = {},
): { start: number; end: number } | null {
  const folded = foldArabicWithMap(haystack, options)
  const key = normalizeArabic(query, options)
  if (key === '') return null
  const at = folded.text.indexOf(key)
  if (at < 0) return null
  return highlightRange(haystack, folded, at, at + key.length)
}

export const ANSWER_STRICTNESS = ['strict', 'diacritics', 'diacritics-hamza'] as const
export type AnswerStrictness = (typeof ANSWER_STRICTNESS)[number]

/** Decks whose subject is the marks or the spelling themselves (ARB-003 rule 5). */
export const MARK_SENSITIVE_DECK_KINDS = ['diacritics', 'spelling', 'vocalization'] as const
export type DeckKind = 'general' | (typeof MARK_SENSITIVE_DECK_KINDS)[number]

export function isAnswerStrictness(value: unknown): value is AnswerStrictness {
  return typeof value === 'string' && (ANSWER_STRICTNESS as readonly string[]).includes(value)
}

/**
 * The strictness a deck actually grades with. A deck about marks or spelling
 * is always strict, whatever its saved level. Anything unknown is strict.
 */
export function effectiveStrictness(saved: unknown, kind: DeckKind = 'general'): AnswerStrictness {
  if ((MARK_SENSITIVE_DECK_KINDS as readonly string[]).includes(kind)) return 'strict'
  return isAnswerStrictness(saved) ? saved : 'strict'
}

/** Folding options for each level. */
export function optionsForStrictness(
  level: AnswerStrictness,
  foldTaMarbuta = false,
): ArabicNormalizeOptions {
  if (level === 'diacritics') {
    return {
      foldAlef: false,
      foldYa: false,
      foldTaMarbuta: false,
      foldHamzaCarriers: false,
      stripMarks: true,
      stripTatweel: true,
      mapDigits: true,
      lowercase: false,
    }
  }
  return {
    foldAlef: true,
    foldYa: true,
    foldTaMarbuta: foldTaMarbuta,
    foldHamzaCarriers: true,
    stripMarks: true,
    stripTatweel: true,
    mapDigits: true,
    lowercase: false,
  }
}

/**
 * Grades a typed answer against the key. Strict compares after trimming and
 * folding whitespace only (ARB-003 rule 1); the other levels fold as
 * {@link optionsForStrictness} says. Ta marbuta against ha only folds when the
 * deck opts in.
 */
export function checkTypedAnswer(
  typed: string,
  key: string,
  settings: { strictness?: unknown; deckKind?: DeckKind; foldTaMarbuta?: boolean } = {},
): boolean {
  const level = effectiveStrictness(settings.strictness, settings.deckKind)
  if (level === 'strict') {
    const tidy = (s: string) => s.replace(/\s+/g, ' ').trim()
    return tidy(typed) === tidy(key)
  }
  const options = optionsForStrictness(level, settings.foldTaMarbuta === true)
  return arabicEquals(typed, key, options)
}
