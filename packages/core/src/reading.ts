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
  /** HRS-001 rule 11: the exact word offset, so a resume point is not rounded to a percent. */
  positionWord: number
  done: boolean
}

/**
 * The next daily fragment: `wordsPerDay` words starting at the source's
 * current position (position is stored as a % — survives long documents).
 */
export function nextFragment(source: ReadingSource, wordsPerDay = 800): ReadingFragment {
  const content = source.content
  const tokens = Array.from(content.matchAll(/\S+/g), (m) => ({
    word: m[0],
    start: m.index ?? 0,
    end: (m.index ?? 0) + m[0].length,
  }))
  const total = tokens.length
  if (total === 0) {
    return {
      text: '',
      fromWord: 0,
      toWord: 0,
      words: 0,
      position: 100,
      positionWord: 0,
      nextPosition: 100,
      done: true,
    }
  }

  // HRS-001 rules 9 and 10: a stored setting can be anything, and a chunk of
  // NaN words is an empty page with NaN saved back as the position. An invalid
  // day size means the default, and an invalid position means the start.
  const daySize = Number.isFinite(wordsPerDay) && wordsPerDay >= 1 ? Math.floor(wordsPerDay) : 800
  const rawPosition = source.position ?? 0
  const position = Number.isFinite(rawPosition) ? clampPct(rawPosition) : 0

  const fromWord = Math.min(total, Math.floor((position / 100) * total))
  const targetEnd = Math.min(total, fromWord + daySize)
  // Rule 11: end on the sentence nearest the limit, within 100 words either
  // side, so a chunk does not stop in the middle of a thought.
  const toWord = snapToSentenceEnd(tokens, targetEnd, fromWord, total, 100)
  // Rule 12: cut the original text between the two word offsets, so paragraph
  // breaks and headings survive instead of being re-joined into one line.
  const text =
    toWord > fromWord ? content.slice(tokens[fromWord]!.start, tokens[toWord - 1]!.end) : ''
  const nextPosition = Math.min(100, (toWord / total) * 100)
  return {
    text,
    fromWord,
    toWord,
    words: toWord - fromWord,
    position,
    positionWord: toWord,
    nextPosition,
    done: toWord >= total,
  }
}

const SENTENCE_END = /[.!?\u061F\u06D4]["'\u201D\u2019)\]]?$/

/**
 * The sentence end closest to `target`, searched within `window` words either
 * side and never before `floor`. Without a candidate the target stands, so a
 * text with no sentence ends at all still chunks.
 */
function snapToSentenceEnd(
  tokens: { word: string }[],
  target: number,
  floor: number,
  total: number,
  window: number,
): number {
  const low = Math.max(floor + 1, target - window)
  const high = Math.min(total, target + window)
  let best = target
  let bestDistance = Infinity
  for (let i = low; i <= high; i += 1) {
    if (!SENTENCE_END.test(tokens[i - 1]!.word)) continue
    const distance = Math.abs(i - target)
    if (distance < bestDistance) {
      bestDistance = distance
      best = i
    }
  }
  return Math.min(total, Math.max(floor, best))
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
  /** HRS-002 rule 10: the calendar day this highlight was last shown. */
  lastShownOn?: string | null
  /** HRS-002 rule 14: a snoozed highlight stays out of the queue until this day. */
  snoozedUntil?: string | null
}

const RESURFACE_HALF_LIFE_DAYS = 14
const DAY_DECAY = Math.LN2 / RESURFACE_HALF_LIFE_DAYS

/**
 * Weight = strength × exp(-daysSinceLastReview × ln2 / 14) × triage factor.
 * Discarded highlights are excluded; kept ones get a 1.25× boost; a highlight
 * that was never reviewed counts as half decayed plus a flat 0.5 with no
 * strength threshold (HRS-002: the threshold in rule 11 is the sentence that is
 * wrong, and the sample row for strength 0.1 is the evidence).
 * Most weighty first, `limit` (default 10) items — the daily resurface queue.
 */
export function resurfaceHighlights(
  highlights: HighlightRow[],
  today: Date,
  limit = 10,
  options: { todayKey?: string } = {},
): (HighlightRow & { weight: number })[] {
  const todayKey = options.todayKey ?? dayKeyOf(today)
  return (
    highlights
      .filter((h) => h.triaged !== 2)
      // Rule 10: something shown today is not shown again today. Rule 14: a
      // snooze holds it out until its day, inclusive of that day.
      .filter((h) => h.lastShownOn !== todayKey)
      .filter((h) => !h.snoozedUntil || h.snoozedUntil < todayKey)
      .map((h) => {
        // Rule 13: a review date that does not parse used to make the weight NaN
        // and scramble the whole sort. It is treated as never reviewed instead.
        const parsed = h.lastReviewedAt ? Date.parse(h.lastReviewedAt) : Number.NaN
        const days = Number.isFinite(parsed)
          ? Math.max(0, (today.getTime() - parsed) / DAY_MS)
          : Infinity // never reviewed → top of the queue
        const decay = days === Infinity ? 0.5 : Math.exp(-days * DAY_DECAY)
        const triageFactor = h.triaged === 1 ? 1.25 : 1
        const weight = clamp01(h.strength * decay * triageFactor + (days === Infinity ? 0.5 : 0))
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
export function resurfaceSeen(
  h: HighlightRow,
  today: Date,
  lastBumpOn?: string | null,
): TriageUpdate {
  const todayKey = dayKeyOf(today)
  // Rule 12: a bump counts once a day. Seeing the same highlight five times in
  // one session is one viewing, not five steps toward full strength.
  const strength = lastBumpOn === todayKey ? h.strength : Math.min(1, h.strength + 0.05)
  return {
    triaged: h.triaged,
    strength,
    lastReviewedAt: today.toISOString(),
  }
}

/** The calendar day of a date, as `YYYY-MM-DD`, for the once-a-day rules. */
export function dayKeyOf(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Rule 14: snoozing sets the day the highlight may come back. */
export function snoozeUntil(today: Date, days: 7 | 30 | 90): string {
  return new Date(today.getTime() + days * DAY_MS).toISOString().slice(0, 10)
}

// ─── Highlight extraction (heuristic, no AI needed) ─────────────────────────

/**
 * Pull the most highlight-worthy sentences from a text — cue-phrase scoring
 * (definitions, numbers, causal words) with a length window. Deterministic
 * alternative to AI extraction; used by POST /api/reading/highlights.
 */
export function extractHighlightCandidates(
  text: string,
  max = 10,
  existing: string[] = [],
): string[] {
  // Rule 6: a negative count used to return all but the last candidate through
  // `slice(0, -1)`. No count means no candidates.
  if (!Number.isFinite(max) || max <= 0) return []

  const sentences = splitSentencesForHighlights(text).filter((s) => {
    // Rule 12: Arabic words are shorter per character, so its window is
    // narrower than the Latin one.
    const arabic = /[\u0600-\u06FF]/.test(s)
    const low = arabic ? 20 : 30
    const high = arabic ? 300 : 400
    return s.length >= low && s.length <= high
  })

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
  const seen = existing.map((e) => e.trim().toLowerCase()).filter(Boolean)
  const scored = sentences.map((s, i) => {
    const lower = s.toLowerCase()
    let score = 0
    for (const c of CUES) if (lower.includes(c)) score += 2
    if (/\d/.test(s)) score += 1.5
    // slight preference for early sentences (authors front-load the point)
    score += Math.max(0, 1 - i / Math.max(1, sentences.length))
    // Rule 13: a sentence already saved as a highlight is not offered again.
    const duplicate = seen.some((e) => e === lower || e.includes(lower))
    return { s, score, i, duplicate }
  })
  return scored
    .filter(({ score, duplicate }) => score >= 2 && !duplicate)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, max)
    .sort((a, b) => a.i - b.i)
    .map(({ s }) => s)
}

/** Abbreviations that do not end a sentence, so `Dr. Smith` stays one sentence. */
const NON_TERMINAL_ABBREVIATIONS = [
  'dr.',
  'mr.',
  'mrs.',
  'ms.',
  'prof.',
  'e.g.',
  'i.e.',
  'vs.',
  'etc.',
]

const TERMINATORS = '.!?\u061F\u06D4'

/**
 * HRS-003 rule 10: split sentences whatever the letter case and whatever the
 * script. The old rule required a Latin capital or a digit after the stop, so
 * Arabic was never split and neither was lowercase text: three Arabic
 * sentences came back as one candidate, and a lowercase note became one glued
 * paragraph.
 */
export function splitSentencesForHighlights(text: string): string[] {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (!flat) return []
  const out: string[] = []
  let start = 0
  for (let i = 0; i < flat.length; i += 1) {
    const ch = flat[i]!
    if (!TERMINATORS.includes(ch)) continue
    let j = i + 1
    // Closing quotes and brackets belong to the sentence that ends here.
    while (j < flat.length && /["'\u201D\u2019)\]]/.test(flat[j]!)) j += 1
    if (j >= flat.length) break
    if (flat[j] !== ' ') continue
    while (j < flat.length && flat[j] === ' ') j += 1
    if (j >= flat.length) break
    const next = flat[j]!
    // A sentence starts with a letter of any script, a digit, a quote or a bracket.
    if (!/[\p{L}\p{N}"'\u201C\u2018(\[]/u.test(next)) continue
    const head = flat.slice(start, i + 1).toLowerCase()
    if (NON_TERMINAL_ABBREVIATIONS.some((a) => head.endsWith(a))) continue
    out.push(flat.slice(start, i + 1).trim())
    start = j
    i = j - 1
  }
  const tail = flat.slice(start).trim()
  if (tail) out.push(tail)
  return out
}

// ─── Ghostreader-style cloze prompt (guardrailed to the source text) ────────

/** Prompt pair for turning reading text into cloze cards (see ai.ts CLOZE_GENERATOR_SYSTEM). */
export function sourceToClozePrompt(text: string): { system: string; prompt: string } {
  return {
    system: `You create cloze deletion flashcards from reading material. Only delete words/phrases that appear VERBATIM in the provided text — never invent or paraphrase answers. One deletion per card, on the conceptually load-bearing term. Return ONLY JSON: { "cards": [{ "text", "answers": [string], "hint" }] }.`,
    prompt: `Make cloze cards from this reading excerpt:\n"""\n${text.slice(0, 12000)}\n"""`,
  }
}
