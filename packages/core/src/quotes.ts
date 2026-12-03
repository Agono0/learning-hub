/**
 * Quotes — deterministic daily pick (stable within one day and under library edits) and milestone
 * quotes for level-ups / streak records. Seeded hash of YYYY-MM-DD, so the
 * server and any cached client agree without sharing state.
 */
import { dateKeyOf } from './streaks'
import { hashString } from './motivation'

/** The six tag words the curated library uses and the library page offers as default chips. */
export const QUOTE_TAGS = [
  'discipline',
  'learning',
  'persistence',
  'focus',
  'mastery',
  'curiosity',
] as const

/** Longest context line a quote accepts (QTS-201). Proposal value from the spec, not measured. */
/**
 * Longest context line on a quote (QTS-201). A context line is one sentence saying who
 * said it, when or why: 140 characters keeps it a line rather than a paragraph, and the
 * seed and the edit route both validate against this same number.
 */
/**
 * Tag chips for the library filter (QTS-202): the curated vocabulary first, in its own
 * order, then any other tag the library actually carries, alphabetical. Data-driven, so
 * a tag a learner typed is filterable without a code change, and the curated order is
 * kept so the chips do not jump around as the library grows.
 */
export function quoteTagVocabulary(
  quotes: Array<{ tags?: string[] | null }>,
  curated: readonly string[] = [],
): string[] {
  const seen = new Set(curated)
  const extra = new Set<string>()
  for (const q of quotes) {
    for (const tag of q.tags ?? []) {
      const clean = tag.trim().toLowerCase()
      if (clean && !seen.has(clean)) extra.add(clean)
    }
  }
  return [...curated, ...[...extra].sort()]
}

/** Allowed values for a quote's rotation (QTS-603). */
export const QUOTE_ROTATIONS = ['daily', 'weekly', 'manual'] as const
export type QuoteRotation = (typeof QUOTE_ROTATIONS)[number]

/** Allowed values for a quote's language (QTS-603). */
export const QUOTE_LANGUAGES = ['en', 'ar', 'other'] as const
export type QuoteLanguage = (typeof QUOTE_LANGUAGES)[number]

/** Longest accepted `source` line on a quote (QTS-603). */
export const QUOTE_SOURCE_MAX = 200

/** Normalises a rotation, defaulting to 'daily' the way the column does. */
export function normaliseQuoteRotation(value?: string | null): QuoteRotation {
  const clean = (value ?? '').trim().toLowerCase()
  return (QUOTE_ROTATIONS as readonly string[]).includes(clean) ? (clean as QuoteRotation) : 'daily'
}

/** True when the value is one of the three accepted languages. */
export function isQuoteLanguage(value: unknown): value is QuoteLanguage {
  return typeof value === 'string' && (QUOTE_LANGUAGES as readonly string[]).includes(value)
}

/** A source line, trimmed and capped, or null when empty. */
export function normaliseQuoteSource(value?: string | null): string | null {
  const clean = (value ?? '').trim()
  return clean ? clean.slice(0, QUOTE_SOURCE_MAX) : null
}

export const QUOTE_CONTEXT_MAX = 140

/** Most tags one quote may carry (QTS-202). */
export const QUOTE_TAGS_MAX = 6

/**
 * Normalise tags for storage and filtering: trim, lowercase, drop empty segments and repeats,
 * keep first-seen order (QTS-202). Arabic letters have no case, so they pass through unchanged.
 */
export function normaliseQuoteTags(tags: readonly string[] | null | undefined): string[] {
  const out: string[] = []
  for (const raw of tags ?? []) {
    const t = raw.trim().toLowerCase()
    if (t && !out.includes(t)) out.push(t)
  }
  return out
}

/** Duplicate key for a quote: trimmed, case-folded text and author (QTS-302). */
export function quoteDuplicateKey(text: string, author: string): string {
  const fold = (v: string) => v.trim().replace(/\s+/g, ' ').toLowerCase()
  return `${fold(text)}|${fold(author)}`
}

/** Minimal quote shape the pickers work on (DB rows satisfy it). */
export interface QuoteLike {
  id?: number
  text: string
  author: string
  tags?: string[] | null
  context?: string | null
}

/**
 * A quote for the day. Each quote gets a weight from FNV-1a of `day|text|author` and the
 * highest weight wins (ties go to the earlier list position). The pick does not depend on
 * list order or length: adding a quote changes today's pick only when the new quote has the
 * highest weight, and removing one changes it only when it was the pick. Text plus author is
 * the same natural key the sync layer uses, so every device agrees without shared state.
 */
export function dailyQuote<T extends QuoteLike>(quotes: T[], date: Date | string): T {
  if (quotes.length === 0) throw new Error('dailyQuote: no quotes available')
  const key = dateKeyOf(date)
  let best = 0
  let bestWeight = -1
  for (let i = 0; i < quotes.length; i++) {
    const q = quotes[i]!
    const weight = hashString(`${key}|${q.text}|${q.author}`)
    if (weight > bestWeight) {
      best = i
      bestWeight = weight
    }
  }
  return quotes[best]!
}

/**
 * Milestone quotes (level-up, streak record, achievement unlock). Prefers
 * quotes tagged for the moment — discipline / persistence / mastery — and
 * falls back to the whole library. Deterministic per kind so re-renders agree.
 */
export const MILESTONE_TAGS: Record<string, string[]> = {
  'level-up': ['mastery', 'discipline'],
  streak: ['persistence', 'discipline'],
  achievement: ['mastery', 'persistence'],
  comeback: ['persistence', 'learning'],
}

/** Deterministic quote for a milestone kind, preferring its MILESTONE_TAGS. */
export function milestoneQuote<T extends QuoteLike>(
  quotes: T[],
  kind: 'level-up' | 'streak' | 'achievement' | 'comeback' | string,
): T {
  if (quotes.length === 0) throw new Error('milestoneQuote: no quotes available')
  const preferred = MILESTONE_TAGS[kind] ?? ['discipline', 'persistence']
  const pool = quotes.filter((q) => (q.tags ?? []).some((t) => preferred.includes(t)))
  const from = pool.length > 0 ? pool : quotes
  return from[hashString('milestone:' + kind) % from.length]
}

/**
 * The library filter the page and the GET route both apply (QTS-301, QTS-603). `language` is
 * 'all' or one of QUOTE_LANGUAGES; a quote with no language counts as English, the column default.
 * Search matches a lowercase substring over text and author, the same rule the repo uses.
 */
export interface QuoteFilter {
  tag?: string | null
  search?: string | null
  favoritesOnly?: boolean
  language?: string | null
}

export interface QuoteFilterable {
  text: string
  author: string
  tags?: readonly string[] | null
  favorite?: boolean
  language?: string | null
}

/** Rows that pass the filter, in their given order. An unknown tag or language matches nothing. */
export function filterQuotes<T extends QuoteFilterable>(
  rows: readonly T[],
  filter: QuoteFilter,
): T[] {
  const tag = filter.tag?.trim() || 'all'
  const search = filter.search?.trim().toLowerCase() || ''
  const language = filter.language?.trim().toLowerCase() || 'all'
  return rows.filter((row) => {
    if (filter.favoritesOnly && !row.favorite) return false
    if (tag !== 'all' && !(row.tags ?? []).includes(tag)) return false
    if (language !== 'all' && (row.language ?? 'en') !== language) return false
    if (search && !`${row.text} ${row.author}`.toLowerCase().includes(search)) return false
    return true
  })
}

/** The language value a quote is shown with: its stored language, or English when unset. */
export function quoteLanguageOf(row: { language?: string | null }): QuoteLanguage {
  return isQuoteLanguage(row.language) ? row.language : 'en'
}
