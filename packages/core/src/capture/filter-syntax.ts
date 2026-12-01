/**
 * Filter syntax on top of the free-text search (spec 17.22, QRY-002).
 *
 * Today `/api/search` splits a query on spaces into at most 6 prefix terms joined by OR, so words
 * like `tag:biology` are searched as literal text, quotes are stripped (no phrase search), a leading
 * minus does not exclude, and AND/NOT are plain terms. This module adds the filter layer in front of
 * that: one pure parser that both web and native call, so the behavior can never drift between them.
 *
 * Grammar (rules 4 and 5):
 * - `key:value` words are read before the free text. Keys: `tag:`, `kind:`, `source:`, `before:`,
 *   `after:` (dates as YYYY-MM-DD in the user's time zone, `before` end-exclusive, `after`
 *   start-inclusive) and `has:` (`file`, `highlight`, `link`).
 * - Values may be quoted (`tag:"deep work"`). A quoted free-text part becomes one FTS phrase
 *   (`"spaced repetition"`), and a leading minus on a word excludes it (`-network`).
 * - The 6-term cap applies to free-text terms only, never to filters, phrases or exclusions.
 *
 * Problems (rules 6 and 7):
 * - An unknown key (`foo:bar`) is kept as searchable text, as today, and reported as an
 *   `unknown-key` problem so the UI can hint 'foo is not a filter'.
 * - An invalid value (`before:yesterday`, `kind:cats`) is dropped entirely: the filter is not
 *   applied and the token is not searched as text either, because searching `before:yesterday` as
 *   text would silently change what the person asked for. The search still runs on the other terms.
 *
 * Documented decisions where the spec is open:
 * - `-` in front of a filter word (`-tag:x`) is NOT a negated filter (the spec defines none); the
 *   whole word minus the dash becomes an excluded text term, so `-tag:x` excludes rows containing
 *   the literal text `tag:x`.
 * - A known key with an empty value (`tag:`) is treated as plain text, not a problem: the person
 *   is mid-typing and a red hint on every keystroke is noise.
 * - Kind and `has:` values match case-insensitively and normalize to the canonical lowercase form.
 * - Date values typed in Eastern Arabic-Indic digits (٠-٩) or Extended Arabic-Indic digits (۰-۹)
 *   are converted to ASCII before parsing (spec's proposal, adopted).
 * - Control characters are replaced with spaces before tokenizing, matching `searchAll`.
 *
 * One parser (consolidation after #424 and #470): the implementation lives in
 * `search/query-parser.ts` (PGS-041, a superset of this grammar that also answers OR groups, typed
 * AST terms with character ranges and the extra operators). This file keeps QRY-002's public entry
 * points so existing callers and the spec's repo placement stay valid: `parseSearchQuery` returns
 * the `parsed` field of the shared parser, which is by contract exactly the QRY-002 shape and
 * behavior documented above (bare `OR` and the extra operators are plain text here, as before).
 * The tests in `tests/filter-syntax.test.ts` pin that contract, so a change to the shared parser
 * that breaks QRY-002 fails them.
 */
import {
  DEFAULT_HAS_VALUES,
  DEFAULT_SEARCH_KINDS,
  FILTER_KEYS,
  MAX_FREE_TERMS,
  isValidDateValue,
  parseOperatorQuery,
  toAsciiDigits,
  type FilterKey,
  type ParseOptions,
  type ParseProblem,
  type ParsedQuery,
  type SearchFilter,
} from '../search/query-parser'

export {
  DEFAULT_HAS_VALUES,
  DEFAULT_SEARCH_KINDS,
  FILTER_KEYS,
  MAX_FREE_TERMS,
  isValidDateValue,
  toAsciiDigits,
}
export type { FilterKey, ParseOptions, ParseProblem, ParsedQuery, SearchFilter }

/**
 * Parse a typed query into free text, phrases, exclusions, valid filters and hints. Never throws.
 * Delegates to the shared parser and returns its QRY-002-shaped result.
 */
export function parseSearchQuery(input: string, options: ParseOptions = {}): ParsedQuery {
  return parseOperatorQuery(input, options).parsed
}

/** Quote a value only when it needs it (a space or a quote inside), escaping embedded quotes away. */
function quoteIfNeeded(value: string): string {
  const clean = value.replace(/"/g, '')
  return /\s/.test(clean) ? `"${clean}"` : clean
}

/**
 * The canonical typed form of a parsed query (rule 9): filter chips and the text box are one
 * state, so editing a chip rewrites this text and editing the text re-parses to the same chips.
 * Filters come first in their typed order, then phrases, free terms and exclusions.
 */
export function formatQuery(parsed: ParsedQuery): string {
  const parts: string[] = []
  for (const f of parsed.filters) parts.push(`${f.key}:${quoteIfNeeded(f.value)}`)
  for (const p of parsed.phrases) parts.push(`"${p.replace(/"/g, '')}"`)
  for (const t of parsed.terms) parts.push(t)
  for (const e of parsed.excluded) parts.push(`-${quoteIfNeeded(e)}`)
  return parts.join(' ')
}
