/**
 * Library search query, built on the platform's operator parser (spec 18/17 LSR-002).
 *
 * There is already one query language in the repo - `parseOperatorQuery`, shared by capture and the omni search -
 * with quotes, a leading minus, `kind:`/`tag:`/`before:`/`after:`, unknown keys kept as text and invalid values
 * reported with a range. The library does not get a second language: this module parses with that parser and then
 * applies the two things the library needs on top of it.
 *
 * First, `kind:` is narrowed to the six kinds a source can be. Second, the platform caps free text at six words
 * because that is what the omni search ships; the library raises it to twelve and reports how many words were left
 * out, because a reader searching their own shelf is asking a narrower question and deserves to be told the box
 * stopped reading their words.
 *
 * One divergence from the spec's wording, deliberate: the spec asks for `in:` to narrow to a document title, but the
 * platform's `in:` means a scope (`in:files`, `in:pages`). Title narrowing uses the platform's `title:` operator
 * instead, so `in:` keeps the meaning it already has everywhere else in the product.
 */
import {
  parseOperatorQuery,
  type OperatorParseResult,
  type QueryParseError,
  type QueryTerm,
} from './query-parser'

export const SOURCE_KINDS = ['pdf', 'epub', 'article', 'paste', 'youtube', 'markdown'] as const
export type SourceKind = (typeof SOURCE_KINDS)[number]

/** The library's free-text limit, higher than the platform's six. */
export const MAX_LIBRARY_WORDS = 12

/** Below this many characters a query is a hint, not a scan of everything. */
export const MIN_QUERY_LENGTH = 3

export interface LibraryFilters {
  kinds: SourceKind[]
  tags: string[]
  /** Document titles to narrow to, from `title:`. */
  titles: string[]
  /** Platform scopes from `in:`. */
  scopes: string[]
  before: string | null
  after: string | null
}

export interface LibraryQuery {
  words: string[]
  phrases: string[]
  excluded: string[]
  filters: LibraryFilters
  /** Operator names that are not operators, searched as text and named in the results line. */
  unknown: string[]
  /** Words the twelve-word limit left out, so the screen can say so. */
  droppedWords: number
  errors: QueryParseError[]
  /** The parse underneath, kept so the executor runs the same structure the screen showed. */
  parsed: OperatorParseResult
}

function emptyFilters(): LibraryFilters {
  return { kinds: [], tags: [], titles: [], scopes: [], before: null, after: null }
}

function applyOperator(filters: LibraryFilters, term: QueryTerm): void {
  if (term.type !== 'operator' || term.negated) return
  const value = term.value
  switch (term.name) {
    case 'kind':
      if ((SOURCE_KINDS as readonly string[]).includes(value))
        filters.kinds.push(value as SourceKind)
      return
    case 'tag':
      filters.tags.push(value.replace(/^#/, ''))
      return
    case 'title':
      if (value !== '') filters.titles.push(value)
      return
    case 'in':
      if (value !== '') filters.scopes.push(value)
      return
    case 'before':
      filters.before = value
      return
    case 'after':
      filters.after = value
      return
    default:
      return
  }
}

export function parseLibraryQuery(text: string): LibraryQuery {
  const result = parseOperatorQuery(text, { kinds: SOURCE_KINDS })
  const query: LibraryQuery = {
    words: [],
    phrases: [],
    excluded: [],
    filters: emptyFilters(),
    unknown: [],
    droppedWords: 0,
    errors: result.errors,
    parsed: result,
  }
  for (const group of result.ast.groups) {
    for (const term of group.terms) {
      if (term.type === 'text') {
        if (term.negated) query.excluded.push(term.value)
        else query.words.push(term.value)
        continue
      }
      if (term.type === 'phrase') {
        if (!term.negated) query.phrases.push(term.value)
        continue
      }
      applyOperator(query.filters, term)
    }
  }
  for (const problem of result.parsed.problems) {
    if (problem.type === 'unknown-key' && !query.unknown.includes(problem.key)) {
      query.unknown.push(problem.key)
    }
  }
  if (query.words.length > MAX_LIBRARY_WORDS) {
    query.droppedWords = query.words.length - MAX_LIBRARY_WORDS
    query.words = query.words.slice(0, MAX_LIBRARY_WORDS)
  }
  return query
}

/** True when the query is too short to scan, so the screen shows a hint instead. */
export function tooShort(text: string): boolean {
  return text.trim().length > 0 && text.trim().length < MIN_QUERY_LENGTH
}

export interface FilterChip {
  key: string
  value: string
  /** The operator that produces this chip when typed, so both paths parse the same way. */
  operator: string
}

export function filterChips(query: LibraryQuery): FilterChip[] {
  const chips: FilterChip[] = []
  for (const kind of query.filters.kinds)
    chips.push({ key: 'kind', value: kind, operator: `kind:${kind}` })
  for (const tag of query.filters.tags)
    chips.push({ key: 'tag', value: tag, operator: `tag:${tag}` })
  for (const title of query.filters.titles) {
    const typedTitle = /\s/.test(title) ? `title:"${title}"` : `title:${title}`
    chips.push({ key: 'title', value: title, operator: typedTitle })
  }
  for (const scope of query.filters.scopes)
    chips.push({ key: 'in', value: scope, operator: `in:${scope}` })
  if (query.filters.after !== null) {
    chips.push({
      key: 'after',
      value: query.filters.after,
      operator: `after:${query.filters.after}`,
    })
  }
  if (query.filters.before !== null) {
    chips.push({
      key: 'before',
      value: query.filters.before,
      operator: `before:${query.filters.before}`,
    })
  }
  return chips
}

/** The query text a chip bar stands for. Chips and typing go through the same parse. */
export function typedFromChips(chips: readonly FilterChip[]): string {
  return chips.map((chip) => chip.operator).join(' ')
}

/** The results line under the box: unknown operators and words left out, in that order. */
export interface ResultsLineItem {
  key: string
  /** The operator name or the number of words, filled into the message. */
  value: string
}

export function resultsLine(query: LibraryQuery): ResultsLineItem[] {
  const items: ResultsLineItem[] = []
  for (const key of query.unknown) items.push({ key: 'l6.search.unknownOperator', value: key })
  if (query.droppedWords > 0) {
    items.push({ key: 'l6.search.wordsDropped', value: String(query.droppedWords) })
  }
  return items
}
