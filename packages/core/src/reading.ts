/**
 * Learning HUB — reading pipeline.
 * SuperMemo-style incremental reading: daily fragment chunker, Readwise-style
 * highlight resurfacing, triage transitions, and the Ghostreader-style cloze
 * prompt (guardrailed to the provided text only).
 * Pure logic — DB layer persists positions/results.
 */

const DAY_MS = 86_400_000

// ─── Incremental reading position ───────────────────────────────────────────

export interface ReadingSource {
  id?: number
  title?: string
  content: string
  /** reading position, 0-100 (% of words already read) */
  position?: number
  /** Exact start word when the caller stores it; beats the rounded percent. */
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
}

/** Default and limits for the words-per-day setting (spec 18.75 HRS-001 rule 9). */
export const WORDS_PER_DAY_DEFAULT = 800
export const WORDS_PER_DAY_MIN = 50
export const WORDS_PER_DAY_MAX = 5000

/**
 * Check the words-per-day setting before it is saved. Only a whole number from 50 to 5000 is
 * accepted; the caller shows the message. The chunker itself never refuses, see `nextFragment`.
 */
export function validateWordsPerDay(
  value: unknown,
): { ok: true; value: number } | { ok: false; error: 'not-a-whole-number' | 'out-of-range' } {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return { ok: false, error: 'not-a-whole-number' }
  }
  if (value < WORDS_PER_DAY_MIN || value > WORDS_PER_DAY_MAX) {
    return { ok: false, error: 'out-of-range' }
  }
  return { ok: true, value }
}

/** How far (in words) the chunk end may move to land on the end of a sentence (rule 11). */
export const CHUNK_SENTENCE_SLACK_WORDS = 100

/** A word ends a sentence when it ends in . ! ? or the Arabic question mark, maybe followed by a closing quote or bracket. */
const SENTENCE_END_WORD = /[.!?؟۔…]+["'”’)\]»]*$/u

/**
 * The next daily fragment: about `wordsPerDay` words starting at the source's current position.
 *
 * - A `wordsPerDay` that is not a finite number uses the default 800, never NaN. Any other number
 *   still gives at least one word (a fraction is floored).
 * - A `position` that is not a number reads from the start (it is repaired when the caller saves
 *   `nextPosition`). A `positionWord`, when the caller has it, is the exact start and beats the
 *   rounded percent.
 * - The chunk ends at the end of the sentence nearest the limit, up to 100 words either way, so a
 *   chunk does not stop mid sentence. With no sentence end in reach it stops at the limit.
 * - The text is cut out of the original between word offsets, so paragraph breaks, headings and
 *   Markdown survive. Text with single spaces reads the same as before.
 */
export function nextFragment(
  source: ReadingSource,
  wordsPerDay: number = WORDS_PER_DAY_DEFAULT,
): ReadingFragment {
  const content = source.content
  // Word tokens with their offsets in the original text (white space separated, so Arabic works).
  const tokens: { start: number; end: number }[] = []
  for (const m of content.matchAll(/\S+/g)) {
    tokens.push({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length })
  }
  const total = tokens.length
  if (total === 0) {
    return {
      text: '',
      fromWord: 0,
      toWord: 0,
      words: 0,
      position: 100,
      nextPosition: 100,
      done: true,
    }
  }
  const rawPos = Number.isFinite(source.position) ? (source.position as number) : 0
  const position = clampPct(rawPos)
  const exact = source.positionWord
  const fromWord =
    typeof exact === 'number' && Number.isInteger(exact) && exact >= 0
      ? Math.min(total, exact)
      : // A tiny epsilon keeps 40 percent of 2000 words at word 800 despite float rounding.
        Math.min(total, Math.floor((position / 100) * total + 1e-9))
  const size = Number.isFinite(wordsPerDay)
    ? Math.max(1, Math.floor(wordsPerDay))
    : WORDS_PER_DAY_DEFAULT
  let toWord = Math.min(total, fromWord + size)
  if (toWord < total) {
    // Look for the sentence end nearest the limit, in range, that still leaves at least one word.
    let best = -1
    let bestDist = Infinity
    const lo = Math.max(fromWord + 1, toWord - CHUNK_SENTENCE_SLACK_WORDS)
    const hi = Math.min(total, toWord + CHUNK_SENTENCE_SLACK_WORDS)
    for (let end = lo; end <= hi; end++) {
      const word = content.slice(tokens[end - 1].start, tokens[end - 1].end)
      if (!SENTENCE_END_WORD.test(word)) continue
      const dist = Math.abs(end - toWord)
      if (dist < bestDist) {
        best = end
        bestDist = dist
      }
    }
    if (best > 0) toWord = best
  }
  const nextPosition = Math.min(100, (toWord / total) * 100)
  return {
    text: fromWord >= toWord ? '' : content.slice(tokens[fromWord].start, tokens[toWord - 1].end),
    fromWord,
    toWord,
    words: toWord - fromWord,
    position,
    nextPosition,
    done: toWord >= total,
  }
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
  /** UTC date (YYYY-MM-DD) the highlight was last shown in the daily list. Shown today means not again today. */
  lastShownOn?: string | null
  /** UTC date (YYYY-MM-DD) until which the learner snoozed it. Not in the queue before that day. */
  snoozedUntil?: string | null
}

/** Snooze lengths the learner can pick, in days (HRS-002 rule 14). */
export const SNOOZE_DAYS = [7, 30, 90] as const

/** Highlights weaker than this get no never-reviewed bonus (HRS-002 rule 11). */
export const NEW_BONUS_MIN_STRENGTH = 0.3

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
export function resurfaceHighlights(
  highlights: HighlightRow[],
  today: Date,
  limit = 10,
): (HighlightRow & { weight: number })[] {
  const todayKey = readingDayKey(today)
  return (
    highlights
      .filter((h) => h.triaged !== 2)
      // A highlight shown today does not come back today (rule 10), and a snoozed one stays out
      // until its day (rule 14).
      .filter((h) => h.lastShownOn !== todayKey)
      .filter((h) => !h.snoozedUntil || h.snoozedUntil <= todayKey)
      .map((h) => {
        // A missing or unreadable review date counts as never reviewed (rule 13), so one bad row
        // cannot give a NaN weight and scramble the list.
        const reviewedMs = h.lastReviewedAt ? Date.parse(h.lastReviewedAt) : NaN
        const never = !Number.isFinite(reviewedMs)
        const days = never ? Infinity : Math.max(0, (today.getTime() - reviewedMs) / DAY_MS)
        const decay = never ? 0.5 : Math.exp(-days * DAY_DECAY)
        const triageFactor = h.triaged === 1 ? 1.25 : 1
        // The never-reviewed bonus is only for highlights that are not weak (rule 11).
        const bonus = never && h.strength >= NEW_BONUS_MIN_STRENGTH ? 0.5 : 0
        const weight = clamp01(h.strength * decay * triageFactor + bonus)
        return { ...h, weight }
      })
      .sort((a, b) => b.weight - a.weight || a.id - b.id)
      .slice(0, limit)
  )
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x))
}

/** Persistable result of a keep/discard triage decision. */
export interface TriageUpdate {
  triaged: HighlightTriageState
  strength: number
  lastReviewedAt: string
  /** Set when the highlight was shown today, so it is not offered again today. */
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
    // The bump counts once per highlight per day (HRS-002 rule 12).
    strength: h.lastShownOn === todayKey ? h.strength : Math.min(1, h.strength + 0.05),
    lastReviewedAt: today.toISOString(),
    lastShownOn: todayKey,
  }
}

// ─── Highlight extraction (heuristic, no AI needed) ─────────────────────────

/** Abbreviations whose full stop does not end a sentence (HRS-003 rule 10). */
const ABBREVIATIONS = new Set(['dr', 'mr', 'mrs', 'ms', 'prof', 'e.g', 'i.e', 'vs', 'etc'])

/**
 * Split a text into sentences. A sentence ends after . ! ? or the Arabic question mark and the
 * Urdu full stop (with any closing quote or bracket), whatever case the next letter is, except
 * after a known abbreviation. A full stop inside a number or a word (3.5, e.g.) has no space after
 * it, so it never splits.
 */
export function splitReadingSentences(text: string): string[] {
  const flat = text.replace(/\s+/g, ' ').trim()
  const out: string[] = []
  let start = 0
  const re = /[.!?؟۔…]+["'”’)\]»]*(?=\s|$)/gu
  for (const m of flat.matchAll(re)) {
    const end = (m.index ?? 0) + m[0].length
    const before = flat.slice(start, m.index ?? 0)
    const lastWord = (before.split(' ').pop() ?? '').toLowerCase().replace(/^[("“'[]+/, '')
    if (m[0].startsWith('.') && ABBREVIATIONS.has(lastWord)) continue
    out.push(flat.slice(start, end).trim())
    start = end
  }
  const rest = flat.slice(start).trim()
  if (rest) out.push(rest)
  return out.filter(Boolean)
}

/** True when most letters in the text are Arabic script. */
function mostlyArabic(s: string): boolean {
  const letters = s.match(/\p{L}/gu) ?? []
  if (letters.length === 0) return false
  const arabic = s.match(/\p{Script=Arabic}/gu) ?? []
  return arabic.length / letters.length > 0.5
}

/** Length window per script, in characters: Latin 30 to 400, Arabic 20 to 300 (HRS-003 rule 12). */
export function candidateWindow(sentence: string): { min: number; max: number } {
  return mostlyArabic(sentence) ? { min: 20, max: 300 } : { min: 30, max: 400 }
}

/** English cue phrases. Other languages have no cue table yet and score on digits and position only. */
const CUES = [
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

export interface CandidateResult {
  /** New candidates in text order. */
  candidates: string[]
  /** Candidates dropped because the source already has that highlight. */
  alreadySaved: number
  /** True when the text is not English, so only digits and position scored (the UI says so). */
  basic: boolean
}

/**
 * Pull the most highlight-worthy sentences from a text: cue-phrase scoring (definitions, numbers,
 * causal words) with a length window, deterministic and with no model call. A candidate that
 * equals or contains an existing highlight of the same source is skipped (rule 13).
 * Used by POST /api/reading/highlights.
 */
export function extractCandidates(
  text: string,
  max = 10,
  existing: readonly string[] = [],
): CandidateResult {
  const limit = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 10
  const sentences = splitReadingSentences(text).filter((s) => {
    const w = candidateWindow(s)
    return s.length >= w.min && s.length <= w.max
  })
  const scored = sentences.map((s, i) => {
    const lower = s.toLowerCase()
    let score = 0
    for (const c of CUES) if (lower.includes(c)) score += 2
    if (/\p{Nd}/u.test(s)) score += 1.5
    // slight preference for early sentences (authors front-load the point)
    score += Math.max(0, 1 - i / Math.max(1, sentences.length))
    return { s, score, i }
  })
  const known = existing.map((e) => e.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const top = scored
    .filter(({ score }) => score >= 2)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .sort((a, b) => a.i - b.i)
  const fresh = top.filter(({ s }) => !known.some((k) => s === k || s.includes(k)))
  return {
    candidates: fresh.map(({ s }) => s),
    alreadySaved: top.length - fresh.length,
    basic: !/[a-z]/i.test(text) || mostlyArabic(text),
  }
}

/** The candidate sentences only, for callers that need no counts. */
export function extractHighlightCandidates(text: string, max = 10): string[] {
  return extractCandidates(text, max).candidates
}

// ─── Ghostreader-style cloze prompt (guardrailed to the source text) ────────

/** Prompt pair for turning reading text into cloze cards (see ai.ts CLOZE_GENERATOR_SYSTEM). */
export function sourceToClozePrompt(text: string): { system: string; prompt: string } {
  return {
    system: `You create cloze deletion flashcards from reading material. Only delete words/phrases that appear VERBATIM in the provided text — never invent or paraphrase answers. One deletion per card, on the conceptually load-bearing term. Return ONLY JSON: { "cards": [{ "text", "answers": [string], "hint" }] }.`,
    prompt: `Make cloze cards from this reading excerpt:\n"""\n${text.slice(0, 12000)}\n"""`,
  }
}
