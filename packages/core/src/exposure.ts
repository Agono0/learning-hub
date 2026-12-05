/**
 * Ambient Exposure Ledger & Lexical Coverage Model.
 *
 * Grounded in learning science:
 * 1. Krashen (1982, 1985): Comprehensible input hypothesis (i+1).
 * 2. Nation (2001) & Laufer (1989): Incidental vocabulary acquisition requires 95%–98%
 *    lexical coverage of running text. Below 95%, reading comprehension breaks down;
 *    above 98%, text is effortless.
 * 3. Waring & Nation (2004), Webb (2007): 5 to 16 spaced encounters are needed to acquire
 *    a word naturally through reading without explicit flashcard drilling.
 */
import { z } from 'zod'

import { dayKey } from './streaks'

export type CoverageZone = 'optimal' | 'frustration' | 'effortless' | 'too_short'

export interface CoverageAnalysis {
  totalTokens: number
  uniqueTokens: number
  knownCount: number
  unknownTokens: Array<{ token: string; count: number }>
  coveragePercent: number
  zone: CoverageZone
}

export interface ExposureRecord {
  createdAt: string // ISO timestamp
  sourceType?: string
}

export const exposureEventSchema = z.object({
  token: z.string().trim().min(1).max(100),
  sourceType: z.enum(['reading', 'note', 'lesson']).default('reading'),
  sourceId: z.number().int().positive().optional(),
  contextSnippet: z.string().max(500).optional(),
})

export const exposureBatchSchema = z.object({
  tokens: z.array(z.string().trim().min(1).max(100)).min(1).max(500),
  sourceType: z.enum(['reading', 'note', 'lesson']).default('reading'),
  sourceId: z.number().int().positive().optional(),
  contextSnippet: z.string().max(500).optional(),
})

const DEFAULT_STOP_WORDS = new Set([
  'the',
  'be',
  'to',
  'of',
  'and',
  'a',
  'in',
  'that',
  'have',
  'i',
  'it',
  'for',
  'not',
  'on',
  'with',
  'he',
  'as',
  'you',
  'do',
  'at',
  'this',
  'but',
  'his',
  'by',
  'from',
  'they',
  'we',
  'her',
  'she',
  'or',
  'an',
  'will',
  'my',
  'all',
  'would',
  'there',
  'their',
  'what',
  'so',
  'up',
  'out',
  'if',
  'about',
  'who',
  'which',
  'me',
])

/**
 * Arabic function words (EXL-001 rule 10). Arabic has no stop list in the old
 * code, so `إلى`, `على` and `من` were counted as vocabulary the learner had met.
 * This is the set the entry names, written from the standard function words of
 * textbook Arabic; it is a starting list and wants a native speaker's review.
 */
export const ARABIC_STOP_WORDS = new Set([
  'في',
  'من',
  'إلى',
  'على',
  'عن',
  'أن',
  'إن',
  'هذا',
  'هذه',
  'ذلك',
  'تلك',
  'التي',
  'الذي',
  'الذين',
  'كان',
  'كانت',
  'يكون',
  'لا',
  'ما',
  'هل',
  'قد',
  'كل',
  'بعض',
  'بين',
  'بعد',
  'قبل',
  'مع',
  'أو',
  'ثم',
  'حتى',
  'إذا',
  'كما',
  'لكن',
  'هو',
  'هي',
  'هم',
  'نحن',
  'أنا',
  'أنت',
  'به',
  'له',
  'فيه',
  'منه',
  'عليه',
])

/** Terms that are words even though they carry symbols (EXL-001 rule 12). */
const SYMBOL_TERMS = new Set(['c++', 'c#', 'f#', 'u.s.a.', 'u.s.', 'e.g.', 'i.e.'])
/** Longest first, so `c#.net` wins over `c#` and `u.s.a.` over `u.s.`. */
const SYMBOL_TERM_RE = /c#\.net|c\+\+|c#|f#|u\.s\.a\.|u\.s\.|e\.g\.|i\.e\./gi
/** Letters, marks and digits stay inside a word; a mark is not a separator. */
const WORD_CHAR = /[\p{L}\p{M}\p{N}'\u2019-]/u
const LETTER_ONLY = /\p{L}/u
const HAN_KANA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u

function scriptOf(word: string): 'arabic' | 'cjk' | 'latin' {
  if (/[\p{Script=Arabic}]/u.test(word)) return 'arabic'
  if (HAN_KANA.test(word)) return 'cjk'
  return 'latin'
}

/**
 * EXL-001 rule 9: the length rule counts letters after removing marks and
 * applies per script, so a two letter Arabic word such as `في` survives the
 * length rule and is removed by the stop list instead, and a single Chinese
 * character is a word.
 */
export function minimumLengthFor(word: string): number {
  const script = scriptOf(word)
  if (script === 'cjk') return 1
  if (script === 'arabic') return 2
  return 3
}

/** Letters left when the vowel marks are removed, which is what the length rule counts. */
function lettersWithoutMarks(word: string): string {
  return word.replace(/\p{M}+/gu, '')
}

export interface TokenizeOptions {
  /** Extra words to treat as known function words, such as the learner's own list. */
  stopWords?: Set<string>
}

export interface TokenizeReport {
  tokens: string[]
  /**
   * True when the text is in a script without spaces and the platform has no
   * segmenter, so the words could not be split and the screen must say so
   * rather than showing a coverage number it cannot support (EXL-001 rule 11).
   */
  unsplitScript: boolean
}

function segmentsWithoutSpaces(text: string): string[] | null {
  const Segmenter = (
    Intl as unknown as {
      Segmenter?: new (
        locale?: string,
        opts?: object,
      ) => { segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }> }
    }
  ).Segmenter
  if (!Segmenter) return null
  const segmenter = new Segmenter(undefined, { granularity: 'word' })
  const out: string[] = []
  for (const part of segmenter.segment(text)) {
    if (part.isWordLike !== false && HAN_KANA.test(part.segment)) out.push(part.segment)
  }
  return out
}

/**
 * Splits text into words with the report (EXL-001 rules 8, 9, 11 and 12).
 *
 * A mark inside a word is part of the word: the old filter replaced every
 * character that was not a letter, so Arabic with vowel marks was cut into
 * single letters and dropped, and `كَتَبَ` disappeared entirely.
 */
export function tokenizeReport(text: string, opts: TokenizeOptions = {}): TokenizeReport {
  if (!text || typeof text !== 'string') return { tokens: [], unsplitScript: false }
  const stop = opts.stopWords ?? DEFAULT_STOP_WORDS
  const lower = text.toLowerCase()
  const words: string[] = []
  // Symbol terms are lifted out before the character scan, because the scan
  // treats `+` and `.` as separators and `C++` would arrive as `c`.
  const withoutSymbols = lower.replace(SYMBOL_TERM_RE, (match) => {
    words.push(match)
    return ' '
  })
  let current = ''
  for (const ch of withoutSymbols) {
    if (WORD_CHAR.test(ch)) {
      current += ch
      continue
    }
    if (current !== '') words.push(current)
    current = ''
  }
  if (current !== '') words.push(current)

  const cjkOnly =
    words.length > 0 && words.every((word) => HAN_KANA.test(word)) && !/\s/.test(text.trim())
  let unsplitScript = false
  if (cjkOnly && words.some((word) => word.length > 3)) {
    const segmented = segmentsWithoutSpaces(text)
    if (segmented) {
      words.length = 0
      words.push(...segmented)
    } else {
      unsplitScript = true
    }
  }

  const tokens: string[] = []
  for (const raw of words) {
    const word = raw.replace(/^['\u2019-]+|['\u2019-]+$/g, '')
    if (word === '') continue
    if (SYMBOL_TERMS.has(word)) {
      tokens.push(word)
      continue
    }
    const letters = lettersWithoutMarks(word)
    if (letters.length < minimumLengthFor(word)) continue
    if (!LETTER_ONLY.test(letters)) continue
    if (/^\p{N}+$/u.test(letters)) continue
    const key = normalizeExposureToken(word)
    if (stop.has(key) || ARABIC_STOP_WORDS.has(key)) continue
    tokens.push(word)
  }
  return { tokens, unsplitScript }
}

/**
 * Normalizes and extracts meaningful lexical tokens from raw text.
 * Keeps vowel marks inside words, applies the per script length rule, and drops
 * function words from both the English and the Arabic list.
 */
export function tokenizeText(text: string, stopWords = DEFAULT_STOP_WORDS): string[] {
  return tokenizeReport(text, { stopWords }).tokens
}

/** EXL-002 rule 8: below this many running tokens a zone would be a guess, so there is none. */
export const COVERAGE_MIN_TOKENS = 100
/** EXL-002 rule 12: the cut points, from the entry's defaults. */
export const COVERAGE_ZONE_LOW = 95
export const COVERAGE_ZONE_HIGH = 98

export interface CoverageOptions {
  /** Words met often enough to count as seen, counted only when the learner turns it on. */
  seenTokens?: Set<string>
  countSeen?: boolean
  minTokens?: number
  zoneLow?: number
  zoneHigh?: number
}

/**
 * Computes lexical coverage percentage against a set of known tokens
 * and identifies the Krashen i+1 difficulty zone (95% - 98% optimal).
 *
 * A text shorter than `COVERAGE_MIN_TOKENS` returns `too_short` and no zone:
 * the old code called an empty text effortless and let a three word text jump
 * between zones on one word, which tells the reader the opposite of the truth.
 */
export function computeLexicalCoverage(
  runningTokens: string[],
  knownTokens: Set<string>,
  opts: CoverageOptions = {},
): CoverageAnalysis {
  const minTokens = opts.minTokens ?? COVERAGE_MIN_TOKENS
  const zoneLow = opts.zoneLow ?? COVERAGE_ZONE_LOW
  const zoneHigh = opts.zoneHigh ?? COVERAGE_ZONE_HIGH
  const seen = opts.countSeen ? (opts.seenTokens ?? new Set<string>()) : new Set<string>()
  const isKnown = (token: string) => knownTokens.has(token) || seen.has(token)

  if (runningTokens.length === 0) {
    return {
      totalTokens: 0,
      uniqueTokens: 0,
      knownCount: 0,
      unknownTokens: [],
      coveragePercent: 100,
      zone: 'too_short',
    }
  }

  let knownRunningCount = 0
  const unknownFreqMap = new Map<string, number>()

  for (const token of runningTokens) {
    if (isKnown(token)) {
      knownRunningCount++
    } else {
      unknownFreqMap.set(token, (unknownFreqMap.get(token) ?? 0) + 1)
    }
  }

  const coveragePercent = Math.round((knownRunningCount / runningTokens.length) * 1000) / 10

  let zone: CoverageZone
  if (runningTokens.length < minTokens) {
    zone = 'too_short'
  } else if (coveragePercent < zoneLow) {
    zone = 'frustration'
  } else if (coveragePercent <= zoneHigh) {
    zone = 'optimal'
  } else {
    zone = 'effortless'
  }

  const unknownTokens = Array.from(unknownFreqMap.entries())
    .map(([token, count]) => ({ token, count }))
    // EXL-002 rule 11: ties break by the word in code point order, so two runs agree.
    .sort((a, b) => b.count - a.count || (a.token < b.token ? -1 : a.token > b.token ? 1 : 0))

  const uniqueTokens = new Set(runningTokens).size

  return {
    totalTokens: runningTokens.length,
    uniqueTokens,
    knownCount: knownRunningCount,
    unknownTokens,
    coveragePercent,
    zone,
  }
}

/** Minimum incidental encounters before a word is offered for SRS promotion (Webb 2007). */
export const PROMOTION_MIN_ENCOUNTERS = 5
/** Minimum distinct calendar days those encounters must span (spacing, Waring & Nation 2004). */
export const PROMOTION_MIN_DAYS = 3

/**
 * Aggregate-form of {@link isEligibleForSrsPromotion} for callers (e.g. SQL
 * GROUP BY rollups) that already hold the counts rather than raw events.
 */
export function meetsPromotionThreshold(
  encounterCount: number,
  distinctDays: number,
  minEncounters = PROMOTION_MIN_ENCOUNTERS,
  minDays = PROMOTION_MIN_DAYS,
): boolean {
  return encounterCount >= minEncounters && distinctDays >= minDays
}

/**
 * Canonical key for an ambient token: lowercase, trimmed, surrounding
 * punctuation removed. Used both when recording and when matching card fronts.
 */
export function normalizeExposureToken(token: string): string {
  return token
    .toLowerCase()
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
}

/**
 * EXL-002 rule 10: a card front and a token are compared through the same
 * normalizer, so a front stored as `Hello!` marks `hello` as learned. Before
 * this, the db compared `lower(trim(front))` with a normalized token and a
 * punctuated front never matched, so the learner saw the same word as unknown
 * after making a card for it.
 */
export function cardFrontMatchesToken(front: string, token: string): boolean {
  const a = normalizeExposureToken(front)
  return a !== '' && a === normalizeExposureToken(token)
}

/** A card front of one word can mark that word learned; a phrase cannot (EXL-002 rule 6). */
export function isSingleWordFront(front: string): boolean {
  return !/\s/.test(normalizeExposureToken(front))
}

export interface PromotionOptions {
  /** The learner's zone offset, as `Date#getTimezoneOffset()`: minutes to add to local time to get UTC. */
  offsetMinutes?: number
}

/**
 * Determines whether an ambient word meets the spaced exposure threshold
 * for 1-click promotion to active SRS flashcards.
 *
 * Default threshold: at least 5 encounters across at least 3 distinct calendar days
 * (Waring & Nation 2004; Webb 2007).
 *
 * EXL-003 rules 3 and 8: an encounter whose time cannot be read is dropped
 * rather than counted as its own day, because five unreadable records used to
 * make a word eligible on five "days" that never happened. The day is the
 * learner's local day when an offset is given, so an evening in Cairo is one
 * evening rather than two UTC days.
 */
export function isEligibleForSrsPromotion(
  encounters: ExposureRecord[],
  minEncounters = PROMOTION_MIN_ENCOUNTERS,
  minDays = PROMOTION_MIN_DAYS,
  opts: PromotionOptions = {},
): boolean {
  const usable = encounters.filter((e) => !Number.isNaN(Date.parse(e.createdAt)))
  if (usable.length < minEncounters) return false

  const distinctDays = new Set(
    usable.map((e) => dayKey(new Date(e.createdAt), opts.offsetMinutes ?? 0)),
  )

  return meetsPromotionThreshold(usable.length, distinctDays.size, minEncounters, minDays)
}

/**
 * EXL-003 rule 7: encounters count once per source and day, so a long text that
 * repeats a word does not reach the promotion threshold on its own.
 */
export function countEncountersPerSourceDay(
  encounters: Array<ExposureRecord & { sourceId?: number; sourceType?: string }>,
  opts: PromotionOptions = {},
): number {
  const seen = new Set<string>()
  for (const e of encounters) {
    const at = Date.parse(e.createdAt)
    if (Number.isNaN(at)) continue
    const day = dayKey(new Date(at), opts.offsetMinutes ?? 0)
    seen.add(`${e.sourceType ?? ''}|${e.sourceId ?? ''}|${day}`)
  }
  return seen.size
}
