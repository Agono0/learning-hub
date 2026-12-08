/**
 * Learning HUB — reading pipeline.
 * SuperMemo-style incremental reading: daily fragment chunker, Readwise-style
 * highlight resurfacing, triage transitions, and the Ghostreader-style cloze
 * prompt (guardrailed to the provided text only).
 * Pure logic — DB layer persists positions/results.
 */

import { normalizeArabic } from './i18n/arabic-text'

const DAY_MS = 86_400_000

// ─── Incremental reading position ───────────────────────────────────────────

export interface ReadingSource {
  id?: number
  title?: string
  content: string
  /** reading position, 0-100 (% of words already read) */
  position?: number
  /** The exact word the next fragment starts at, when the caller has it; it beats the rounded percent. */
  positionWord?: number | null
}

/** One day's incremental-reading chunk with position bookkeeping. */
export interface ReadingFragment {
  text: string
  fromWord: number
  toWord: number
  words: number
  /** position BEFORE this fragment */
  position: number
  /** position to persist after reading this fragment */
  nextPosition: number
  done: boolean
  /** HLQ-003 rule 7: the sentence the card shows at the end, or null mid source. */
  messageKey: string | null
}

/** HLQ-003 rule 6: the size a reader may pick, and the size used when the setting is unusable. */
export const WORDS_PER_DAY_MIN = 50
export const WORDS_PER_DAY_MAX = 5_000
export const WORDS_PER_DAY_DEFAULT = 800

/** A size that is not a number, or outside 50 to 5000, is replaced rather than passed on. */
export function clampWordsPerDay(wordsPerDay: number): number {
  if (!Number.isFinite(wordsPerDay)) return WORDS_PER_DAY_DEFAULT
  const whole = Math.trunc(wordsPerDay)
  if (whole < WORDS_PER_DAY_MIN || whole > WORDS_PER_DAY_MAX) return WORDS_PER_DAY_DEFAULT
  return whole
}

/**
 * The next daily fragment: `wordsPerDay` words starting at the source's
 * current position (position is stored as a % — survives long documents).
 *
 * A source read to the end returns a finished state rather than an empty
 * fragment, because an empty fragment reads as a bug to the person looking at
 * it (HLQ-003 rule 7).
 */
export function nextFragment(
  source: ReadingSource,
  wordsPerDay = WORDS_PER_DAY_DEFAULT,
): ReadingFragment {
  const words = source.content.split(/\s+/).filter(Boolean)
  const total = words.length
  if (total === 0) {
    return {
      text: '',
      fromWord: 0,
      toWord: 0,
      words: 0,
      position: 100,
      nextPosition: 100,
      done: true,
      messageKey: 'l7f.reading.empty',
    }
  }
  const position = Number.isFinite(source.position) ? clampPct(source.position as number) : 0
  const exact = source.positionWord
  const fromWord =
    typeof exact === 'number' && Number.isInteger(exact) && exact >= 0
      ? Math.min(total, exact)
      : // A tiny epsilon keeps 40 percent of 2000 words at word 800 despite float rounding.
        Math.min(total, Math.floor((position / 100) * total + 1e-9))
  const size = clampWordsPerDay(wordsPerDay)
  const toWord = Math.min(total, fromWord + size)
  const nextPosition = Math.min(100, (toWord / total) * 100)
  const finished = toWord >= total
  return {
    text: words.slice(fromWord, toWord).join(' '),
    fromWord,
    toWord,
    words: toWord - fromWord,
    position,
    nextPosition,
    done: finished,
    messageKey: finished ? 'l7f.reading.finished' : null,
  }
}

/** HLQ-003 rule 8: the place kept alongside the percent, so an edit can move it to the nearest match. */
export interface FragmentAnchor {
  word: number
  text: string
}

/** Whole words only: a half word in the anchor would never match again after an edit. */
export function fragmentAnchor(fragment: ReadingFragment, chars = 20): FragmentAnchor {
  const words: string[] = []
  let length = 0
  for (const word of fragment.text.split(/\s+/).filter(Boolean)) {
    const extra = words.length === 0 ? word.length : word.length + 1
    if (length + extra > chars && words.length > 0) break
    words.push(word)
    length += extra
  }
  return { word: fragment.fromWord, text: words.join(' ') }
}

/**
 * HLQ-003 rule 8: after an edit, find the anchored words again and return the
 * percent for them. A position stored only as a percent moves by the size of an
 * edit at the start; the anchor does not.
 */
export function positionFromAnchor(source: ReadingSource, anchor: FragmentAnchor): number {
  const words = source.content.split(/\s+/).filter(Boolean)
  const total = words.length
  if (total === 0) return 100
  const wanted = anchor.text.split(/\s+/).filter(Boolean).slice(0, 4)
  if (wanted.length === 0) return clampPct((anchor.word / total) * 100)
  const first = wanted[0]!
  const from = Math.max(0, anchor.word - 200)
  for (let i = from; i < Math.min(total, anchor.word + 200); i += 1) {
    if (words[i] !== first) continue
    let match = true
    for (let k = 0; k < wanted.length; k += 1) {
      if (words[i + k] !== wanted[k]) {
        match = false
        break
      }
    }
    if (match) return clampPct((i / total) * 100)
  }
  return clampPct((anchor.word / total) * 100)
}

function clampPct(p: number): number {
  return Math.min(100, Math.max(0, p))
}

// ─── Highlight resurfacing (Readwise-style) ─────────────────────────────────

export type HighlightTriageState = 0 | 1 | 2 // 0 new, 1 kept, 2 discarded

/** Highlight row the resurfacing queue needs. */
export interface HighlightRow {
  id: number
  sourceId: number
  text: string
  /** 0..1 memory strength (Readwise-like weight accumulator) */
  strength: number
  lastReviewedAt?: string | null
  triaged: HighlightTriageState
  /** UTC date (YYYY-MM-DD) the highlight was last shown on; it does not come back the same day. */
  lastShownOn?: string | null
  /** UTC date (YYYY-MM-DD) until which the learner snoozed it. Not in the queue before that day. */
  snoozedUntil?: string | null
}

/** Snooze lengths the learner can pick, in days (HRS-002 rule 14). */
export const SNOOZE_DAYS = [7, 30, 90] as const

/** The UTC calendar day of a date, as YYYY-MM-DD. */
export function readingDayKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** The day a snooze of `days` days ends, as YYYY-MM-DD. Only 7, 30 and 90 are accepted. */
export function highlightSnoozeUntil(today: Date, days: number): string | null {
  if (!(SNOOZE_DAYS as readonly number[]).includes(days)) return null
  return readingDayKey(new Date(today.getTime() + days * DAY_MS))
}

const RESURFACE_HALF_LIFE_DAYS = 14
const DAY_DECAY = Math.LN2 / RESURFACE_HALF_LIFE_DAYS

/**
 * Weight = strength × exp(-daysSinceLastReview × ln2 / 14) × triage factor.
 * Discarded highlights are excluded; kept ones get a 1.25× boost.
 * Most weighty first, `limit` (default 10) items — the daily resurface queue.
 */
/** HLQ-002 rule 6 and 7: a queue limit that is not a number or is out of range is replaced. */
export function clampLimit(limit: number, fallback = 10): number {
  if (!Number.isFinite(limit)) return fallback
  return Math.min(50, Math.max(1, Math.trunc(limit)))
}

/** HLQ-002 rule 10: how many brand new highlights may take queue slots in one day. */
export const NEW_PER_DAY_DEFAULT = 3

export interface ResurfaceOptions {
  /** New highlights allowed in the queue; the rest of the slots go to older ones. */
  newPerDay?: number
}

export interface ResurfaceQueue {
  items: (HighlightRow & { weight: number })[]
  /** Review dates that could not be read and were treated as never reviewed. */
  repairedDates: number
  /** Review dates in the future, treated as today. */
  futureDates: number
}

function reviewDays(
  row: HighlightRow,
  today: Date,
): { days: number; repaired: boolean; future: boolean } {
  if (!row.lastReviewedAt) return { days: Infinity, repaired: false, future: false }
  const at = Date.parse(row.lastReviewedAt)
  if (!Number.isFinite(at)) return { days: Infinity, repaired: true, future: false }
  const days = (today.getTime() - at) / DAY_MS
  if (days < 0) return { days: 0, repaired: false, future: true }
  return { days, repaired: false, future: false }
}

/**
 * The daily queue with its repairs and its cap on new items (HLQ-002 rules 8,
 * 9, 10 and 6).
 *
 * A review date that cannot be read counts as never reviewed, so the weight is
 * always a finite number: a `NaN` weight makes the sort order depend on the
 * runtime, which can hide the highlight the reader most needs or push it to the
 * end of a ten item queue. A date in the future is treated as today. New
 * highlights are capped so an extract of eight candidates cannot take the whole
 * queue away from the highlights the reader already kept.
 */
export function resurfaceQueue(
  highlights: HighlightRow[],
  today: Date,
  limit = 10,
  opts: ResurfaceOptions = {},
): ResurfaceQueue {
  let repairedDates = 0
  let futureDates = 0
  const todayKey = readingDayKey(today)
  const scored = highlights
    .filter((h) => h.triaged !== 2)
    // A highlight shown today does not come back today (HRS-002 rule 10), and a snoozed one stays
    // out until its day (rule 14).
    .filter((h) => h.lastShownOn !== todayKey)
    .filter((h) => !h.snoozedUntil || h.snoozedUntil <= todayKey)
    .map((h) => {
      const { days, repaired, future } = reviewDays(h, today)
      if (repaired) repairedDates += 1
      if (future) futureDates += 1
      const decay = days === Infinity ? 0.5 : Math.exp(-days * DAY_DECAY)
      const triageFactor = h.triaged === 1 ? 1.25 : 1
      const weight = clamp01(h.strength * decay * triageFactor + (days === Infinity ? 0.5 : 0))
      return { ...h, weight, isNew: days === Infinity }
    })
    .sort((a, b) => b.weight - a.weight || a.id - b.id)

  const cap = Math.max(0, Math.trunc(opts.newPerDay ?? NEW_PER_DAY_DEFAULT))
  const wanted = clampLimit(limit)
  const items: (HighlightRow & { weight: number })[] = []
  let newTaken = 0
  for (const row of scored) {
    if (items.length >= wanted) break
    if (row.isNew) {
      if (newTaken >= cap) continue
      newTaken += 1
    }
    const { isNew: _isNew, ...rest } = row
    items.push(rest)
  }
  return { items, repairedDates, futureDates }
}

/**
 * The plain weight sort, without the new-per-day cap, for callers that want
 * every candidate ranked. Repairs and the limit clamp still apply, because a
 * finite weight and a clamped limit are correctness rather than policy.
 */
export function resurfaceHighlights(
  highlights: HighlightRow[],
  today: Date,
  limit = 10,
): (HighlightRow & { weight: number })[] {
  return resurfaceQueue(highlights, today, limit, { newPerDay: Infinity }).items
}

/** HLQ-002 rule 11: how long a discarded highlight can be brought back. */
export const RESTORE_WINDOW_DAYS = 30

/**
 * Bringing a discarded highlight back sets it to new with a quarter strength,
 * so it returns to the library and to resurfacing without pretending it is
 * strong again. Past the window the row stays discarded.
 */
export function restoreHighlight(
  highlight: HighlightRow,
  today: Date,
): (TriageUpdate & { triaged: 0 }) | null {
  if (highlight.triaged !== 2) return null
  const discardedAt = highlight.lastReviewedAt ? Date.parse(highlight.lastReviewedAt) : Number.NaN
  if (Number.isFinite(discardedAt)) {
    const days = (today.getTime() - discardedAt) / DAY_MS
    if (days > RESTORE_WINDOW_DAYS) return null
  }
  return { triaged: 0, strength: 0.25, lastReviewedAt: today.toISOString() }
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x))
}

/** Persistable result of a keep/discard triage decision. */
export interface TriageUpdate {
  triaged: HighlightTriageState
  strength: number
  lastReviewedAt: string
  lastShownOn?: string
}

/**
 * Apply a keep/discard triage decision → the fields to persist.
 * keep: triaged=1, strength up (capped at 1), reviewed today.
 * discard: triaged=2, strength collapses (excluded from resurfacing).
 */
export function triageUpdate(
  h: HighlightRow,
  action: 'keep' | 'discard',
  today: Date,
): TriageUpdate {
  const lastReviewedAt = today.toISOString()
  if (action === 'discard') {
    return { triaged: 2, strength: Math.max(0, h.strength * 0.25), lastReviewedAt }
  }
  return { triaged: 1, strength: Math.min(1, h.strength + 0.15), lastReviewedAt }
}

/**
 * Merely seeing a resurfaced highlight ("promote-if-known") nudges strength up
 * without triage — Readwise's passive resurfacing effect.
 */
export function resurfaceSeen(h: HighlightRow, today: Date): TriageUpdate {
  const todayKey = readingDayKey(today)
  return {
    triaged: h.triaged,
    // Seen twice on the same day counts once.
    strength: h.lastShownOn === todayKey ? h.strength : Math.min(1, h.strength + 0.05),
    lastReviewedAt: today.toISOString(),
    lastShownOn: todayKey,
  }
}

// ─── Highlight extraction (heuristic, no AI needed) ─────────────────────────

/**
 * Arabic letters, which carry no case. The original split needed a capital
 * letter after the full stop, so an Arabic paragraph never split and arrived as
 * one item that the length window then dropped: the helper silently suggested
 * nothing for Arabic (spec 18.68 HLX-003 rule 3).
 */
const ARABIC_LETTER =
  /[\u0621-\u064A\u0660-\u0669\u066E\u066F\u0671-\u06D3\u06FA-\u06FF\u0750-\u077F\u08A0-\u08FF]/
const SENTENCE_END = new Set(['.', '!', '?', '\u061F', '\u06D4'])
const ARABIC_COMMA = '\u060C'
/** An Arabic comma only ends a sentence once the sentence is long enough to be worth ending. */
const ARABIC_COMMA_MIN = 120

/**
 * Titles and Latin abbreviations that carry a full stop without ending a
 * sentence (HLQ-001 rule 10). Without this list "Dr. Smith found that" splits
 * after "Dr.", the title fragment is dropped as too short, and the highlight
 * loses the person it is about.
 */
const ABBREVIATIONS = new Set([
  'dr',
  'mr',
  'mrs',
  'ms',
  'prof',
  'sr',
  'jr',
  'st',
  'vs',
  'etc',
  'eg',
  'ie',
  'cf',
  'al',
  'fig',
  'no',
  'us',
])

function abbreviationBefore(text: string, dotAt: number): boolean {
  const before = text.slice(Math.max(0, dotAt - 12), dotAt)
  const match = /([A-Za-z][A-Za-z.]*)$/.exec(before)
  if (!match) return false
  return ABBREVIATIONS.has(match[1]!.replace(/\./g, '').toLowerCase())
}

/**
 * Sentences of a text. A terminator ends a sentence when what follows looks like
 * the start of a new one: a capital, a digit, a quote, an open bracket or an
 * Arabic letter. Arabic has no capitals, so the letter test is what makes the
 * split work there. A full stop after a known title or abbreviation does not end
 * a sentence.
 */
export function splitSentences(text: string): string[] {
  const flat = text.replace(/\s+/g, ' ').trim()
  const out: string[] = []
  let from = 0
  for (let i = 0; i < flat.length; i += 1) {
    const ch = flat[i]!
    const ends = SENTENCE_END.has(ch)
    const longEnoughComma = ch === ARABIC_COMMA && i - from >= ARABIC_COMMA_MIN
    if (!ends && !longEnoughComma) continue
    if (ch === '.' && abbreviationBefore(flat, i)) continue
    const next = flat[i + 1]
    if (next !== undefined && next !== ' ') continue
    const after = flat.slice(i + 2)
    const head = after[0]
    const startsNew =
      longEnoughComma ||
      (head !== undefined && (/[A-Z0-9"\u201c(]/.test(head) || ARABIC_LETTER.test(head)))
    if (!startsNew) continue
    const sentence = flat.slice(from, i + 1).trim()
    if (sentence !== '') out.push(sentence)
    from = i + 2
  }
  const tail = flat.slice(from).trim()
  if (tail !== '') out.push(tail)
  return out
}

/** English cue phrases (HLQ-001 rule 9): definition, cause, quantity, emphasis. */
const EN_CUES = [
  'is defined as',
  'means that',
  'because',
  'therefore',
  'the key',
  'in other words',
  'the most',
  'it turns out',
  'research shows',
  'we found',
  'conclude',
  'principle',
  'important',
  'never',
  'always',
  'first',
  'discovered',
  'proves',
  'rule',
  'percent',
  '%',
]

/**
 * Arabic cue phrases for the same jobs (HLQ-001 rule 9), grouped by the job each one does so a
 * reviewer can judge a group instead of a flat list (#5758).
 *
 * The twelve phrases this list started with found nothing in six ordinary textbook sentences about
 * the cell (#5758): they carried emphasis and quantity but no way to say "this sentence names a term
 * and defines it", which is what an explanatory Arabic sentence actually does. The definition and
 * finding groups below are that missing half, and the sentence `الخلية هي الوحدة الأساسية للحياة`
 * now scores on `الأساسية` instead of scoring nothing.
 *
 * The copula is deliberately absent: `هو`, `هي`, `من` and `في` are in nearly every Arabic sentence,
 * and one cue is worth 2 against a threshold of 2, so adding one of them would make the whole page
 * a highlight. The patterns do the job instead.
 *
 * Still a list a native speaker can improve, and the review note the spec asks for stands.
 */
const AR_CUES = [
  // Definition: naming a term and saying what it is.
  'يعرف بأنه',
  'تعريف',
  'هو عبارة عن',
  'عبارة عن',
  'يقصد به',
  'يطلق عليه',
  'يسمى',
  'يعني أن',
  'بمعنى',
  // Cause and consequence.
  'لأن',
  'بسبب',
  'نتيجة لذلك',
  'لذلك',
  'بالتالي',
  'لذا',
  'إذن',
  // Findings and evidence.
  'تشير الدراسات',
  'تشير',
  'أظهرت',
  'أثبتت',
  'يؤكد',
  'الأبحاث',
  'الدراسات',
  'وفقا ل',
  // Emphasis and importance.
  'مهم',
  'أهم',
  'الأهم',
  'أهمية',
  'الرئيسي',
  'الرئيسية',
  'الأساسي',
  'الأساسية',
  'المفتاح',
  'الجوهري',
  // Quantity and degree.
  'بالمئة',
  'بالمائة',
  'في المئة',
  'نسبة',
  // Sequence and conclusion.
  'أولا',
  'ثانيا',
  'أخيرا',
  'الخلاصة',
  'دائمًا',
  'أبدًا',
]

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Word boundaries, not substrings: "firstly" is not "first" and "Neverland" is not "never". */
const EN_CUE_RES = EN_CUES.map(
  (cue) => new RegExp(`(?<![\\p{L}])${escapeRegExp(cue)}(?![\\p{L}])`, 'iu'),
)

const ARABIC_PREFIXES = new Set(['و', 'ف', 'ب', 'ل', 'ك'])
const ARABIC_LETTER_RE = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FF\u0750-\u077F\u08A0-\u08FF]/

/** Arabic glues its conjunctions to the next word, so a cue may sit one prefix in. */
function hasArabicCue(folded: string, cue: string): boolean {
  let at = folded.indexOf(cue)
  while (at >= 0) {
    const before = at === 0 ? undefined : folded[at - 1]
    const beforeThat = at < 2 ? undefined : folded[at - 2]
    const cleanStart = before === undefined || !ARABIC_LETTER_RE.test(before)
    const prefixed =
      before !== undefined &&
      ARABIC_PREFIXES.has(before) &&
      (beforeThat === undefined || !ARABIC_LETTER_RE.test(beforeThat))
    if (cleanStart || prefixed) return true
    at = folded.indexOf(cue, at + 1)
  }
  return false
}

/**
 * HLQ-001 rule 11: a number is a cue only when it is a quantity, so "room 12"
 * does not make a highlight. The rule as written ("2 or more characters") does
 * not exclude "12", which is the example it gives, so the count is three digits,
 * a decimal, or a percent sign.
 */
function hasNumberCue(text: string): boolean {
  return (
    /[0-9\u0660-\u0669\u06F0-\u06F9]{3,}/.test(text) ||
    /[0-9][.,][0-9]/.test(text) ||
    /[%\u066A]/.test(text)
  )
}

function cueScore(sentence: string): number {
  let score = 0
  for (const re of EN_CUE_RES) if (re.test(sentence)) score += 2
  const folded = normalizeArabic(sentence)
  for (const cue of AR_CUES) if (hasArabicCue(folded, normalizeArabic(cue))) score += 2
  if (hasNumberCue(sentence)) score += 1.5
  return score
}

/** HLQ-001 rule 12: a long sentence is cut at its last clause break rather than dropped. */
export function cutLongSentence(sentence: string, max = 400): string {
  if (sentence.length <= max) return sentence
  const window = sentence.slice(0, max)
  const breaks = [', ', '; ', '\u060C ', '\u061B ', ' - ', ' \u2014 ']
  let at = -1
  for (const brk of breaks) at = Math.max(at, window.lastIndexOf(brk))
  if (at > 0) return sentence.slice(0, at).trim()
  const space = window.lastIndexOf(' ')
  return (space > 0 ? sentence.slice(0, space) : window).trim()
}

/** HLQ-001 rule 12: `max` is clamped to 1 to 50 and a value that is not a number uses the default. */
export function clampMax(max: number, fallback = 10): number {
  if (!Number.isFinite(max)) return fallback
  return Math.min(50, Math.max(1, Math.trunc(max)))
}

export interface ExtractionReport {
  candidates: string[]
  /** Sentences the length window let through. */
  seen: number
  /** Sentences that scored at least 2. */
  scored: number
}

/**
 * The extractor with its counts (HLQ-001 rule 13), so an empty result can say
 * why it is empty instead of only that it is.
 */
export function extractHighlightReport(text: string, max = 10): ExtractionReport {
  const sentences = splitSentences(text)
    .map((sentence) => cutLongSentence(sentence))
    .filter((sentence) => sentence.length >= 30)
  const scored = sentences
    .map((s, i) => ({
      s,
      score: cueScore(s) + Math.max(0, 1 - i / Math.max(1, sentences.length)),
      i,
    }))
    .filter(({ score }) => score >= 2)
  const seenKeys = new Set<string>()
  const unique = scored.filter(({ s }) => {
    const key = normalizeArabic(s).toLowerCase()
    if (seenKeys.has(key)) return false
    seenKeys.add(key)
    return true
  })
  const candidates = unique
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, clampMax(max))
    .sort((a, b) => a.i - b.i)
    .map(({ s }) => s)
  return { candidates, seen: sentences.length, scored: scored.length }
}

/**
 * Pull the most highlight-worthy sentences from a text — cue-phrase scoring
 * (definitions, numbers, causal words) with a length window. Deterministic
 * alternative to AI extraction; used by POST /api/reading/highlights.
 */
export function extractHighlightCandidates(text: string, max = 10): string[] {
  return extractHighlightReport(text, max).candidates
}

// ─── Ghostreader-style cloze prompt (guardrailed to the source text) ────────

/** Prompt pair for turning reading text into cloze cards (see ai.ts CLOZE_GENERATOR_SYSTEM). */
export function sourceToClozePrompt(text: string): { system: string; prompt: string } {
  return {
    system: `You create cloze deletion flashcards from reading material. Only delete words/phrases that appear VERBATIM in the provided text — never invent or paraphrase answers. One deletion per card, on the conceptually load-bearing term. Return ONLY JSON: { "cards": [{ "text", "answers": [string], "hint" }] }.`,
    prompt: `Make cloze cards from this reading excerpt:\n"""\n${text.slice(0, 12000)}\n"""`,
  }
}
