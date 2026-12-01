/**
 * Search operator parser (spec 04.02 PGS-041), built as a superset of the
 * QRY-002 filter syntax in `capture/filter-syntax.ts` (L6's PR #424).
 *
 * Why a superset rather than a second language: QRY-002 and PGS-041 share the
 * `key:value` surface, quotes, leading minus and the never-throw contract.
 * QRY-002's output shape (`ParsedQuery`: terms, phrases, excluded, filters,
 * problems) is therefore this module's output contract too, and
 * `toParsedQuery()` emits exactly that shape so `/api/search` keeps one
 * executor. What this module adds on top:
 *
 * - OR groups: `a b OR c` is a disjunction of AND groups (PGS-041 rule 4).
 * - Typed AST terms with character ranges, so the page underlines errors
 *   in place instead of re-parsing a message (PGS-041 rule 7).
 * - Operator negation for the PGS-041-only keys (`-path:old`), since QRY-002
 *   documents that a `-` before its own filter keys is literal text.
 * - Extra operators: path, title, in, is, due, created — with comparison
 *   values for the date ones (`due:<7d`, `created:>2026-01-01`).
 *
 * QRY-002's documented decisions are preserved exactly, because they are the
 * behavior the capture route already ships: a 6-term cap on free text only,
 * an unknown key kept as searchable text, an invalid known-key value dropped
 * without being searched, `tag:` mid-typing treated as plain text, dates as
 * strict YYYY-MM-DD with Arabic-Indic digits folded to ASCII, and kind/has
 * values canonicalized case-insensitively.
 *
 * One intentional divergence: `OR` separates disjunctive groups here, where
 * QRY-002 searches it as the literal word. The rule is exact and narrow: the
 * uppercase word `OR`, unquoted, with whitespace around it, and only between
 * groups that already have terms. A lowercase `or`, a quoted `"OR"`, and a
 * leading or trailing `OR` all stay literal search terms. The differential
 * test's corpus excludes a bare `OR` for that reason; every other query must
 * agree.
 *
 * Positions are JavaScript string indices (UTF-16 code units) on the same
 * string the caller sent, so the page can slice with them directly.
 */

export type FilterKey = 'tag' | 'kind' | 'source' | 'before' | 'after' | 'has'
export type ExtraOperatorName = 'path' | 'title' | 'in' | 'is' | 'due' | 'created'
export type OperatorName = FilterKey | ExtraOperatorName

/** QRY-002 filter keys, in the order the help popover lists them. */
export const FILTER_KEYS: readonly FilterKey[] = ['tag', 'kind', 'source', 'before', 'after', 'has']

/** Operators PGS-041 adds on top of QRY-002. */
export const EXTRA_OPERATORS: readonly ExtraOperatorName[] = [
  'path',
  'title',
  'in',
  'is',
  'due',
  'created',
]

export const OPERATORS: readonly OperatorName[] = [...FILTER_KEYS, ...EXTRA_OPERATORS]

/** The 18 result kinds of /api/search, mirrored from QRY-002 so both agree. */
export const DEFAULT_SEARCH_KINDS = [
  'task',
  'note',
  'card',
  'lesson',
  'highlight',
  'idea',
  'journal',
  'quote',
  'source',
  'project',
  'mindmap',
  'canvas',
  'palace',
  'goal',
  'habit',
  'capture',
  'sq3r',
  'chat',
] as const

/** Values `has:` accepts; QRY-002's set, which PGS-041's `has:attachment` maps onto as `file`. */
export const DEFAULT_HAS_VALUES = ['file', 'highlight', 'link'] as const

/** Values the PGS-041-only enum operators accept. */
export const OPERATOR_VALUES: Partial<Record<ExtraOperatorName, readonly string[]>> = {
  in: ['comments', 'files', 'pages', 'rows'],
  is: ['unchecked', 'checked', 'archived', 'published'],
}

/** Free-text terms keep QRY-002's historical cap; filters, phrases and exclusions are uncapped. */
export const MAX_FREE_TERMS = 6

export interface TermRange {
  start: number
  end: number
}

export type QueryTerm =
  | ({ type: 'text'; value: string; negated: boolean } & TermRange)
  | ({ type: 'phrase'; value: string; negated: boolean } & TermRange)
  | ({
      type: 'operator'
      name: OperatorName
      value: string
      negated: boolean
    } & TermRange)

export interface QueryGroup {
  terms: QueryTerm[]
}

/** OR of AND groups: `a b OR c` is `[{a,b},{c}]`. */
export interface SearchAst {
  groups: QueryGroup[]
}

export type QueryErrorCode =
  'unbalanced-quote' | 'invalid-operator-value' | 'unknown-operator-value'

export interface QueryParseError extends TermRange {
  code: QueryErrorCode
  message: string
}

/** QRY-002's filter list: only its own keys, so the shape never drifts. */
export type SearchFilter = { key: FilterKey; value: string; negated?: boolean }

export type ParseProblem =
  | { type: 'unknown-key'; key: string; text: string }
  | { type: 'invalid-value'; key: FilterKey; value: string; suggestion?: string }

/** QRY-002's output shape; the executor consumes this. */
export interface ParsedQuery {
  terms: string[]
  phrases: string[]
  excluded: string[]
  filters: SearchFilter[]
  problems: ParseProblem[]
}

export interface ParseOptions {
  kinds?: readonly string[]
  hasValues?: readonly string[]
}

export interface OperatorParseResult {
  ast: SearchAst
  errors: QueryParseError[]
  /** Exactly what QRY-002's parser would emit for the same input. */
  parsed: ParsedQuery
}

/** Convert Eastern Arabic-Indic and Extended Arabic-Indic digits to ASCII. */
export function toAsciiDigits(s: string): string {
  return s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const code = ch.codePointAt(0) ?? 0
    const digit = code >= 0x06f0 ? code - 0x06f0 : code - 0x0660
    return String(digit)
  })
}

/** Strict YYYY-MM-DD: shape plus a real calendar day (2026-02-30 is not a date). */
export function isValidDateValue(raw: string): boolean {
  const s = toAsciiDigits(raw)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return false
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const d = new Date(Date.UTC(year, month - 1, day))
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day
}

/** A relative window (`<7d`, `<=30d`) or a comparison against a date (`>2026-01-01`). */
export function isValidDateExpression(raw: string): boolean {
  const s = toAsciiDigits(raw.trim())
  if (isValidDateValue(s)) return true
  const rel = /^(<=|>=|<|>)(\d{1,4})d$/.exec(s)
  if (rel) return Number(rel[2]) > 0
  const cmp = /^(<=|>=|<|>)(\d{4}-\d{2}-\d{2})$/.exec(s)
  return cmp ? isValidDateValue(cmp[2]) : false
}

/** Replace control characters with spaces, keeping length so positions stay true. */
function stripControls(input: string): string {
  return input.replace(/[\x00-\x1F\x7F]/g, ' ')
}

interface Token {
  text: string
  quoted: boolean
  negated: boolean
  start: number
  end: number
}

/** QRY-002's tokenizer, with positions: quotes toggle a span, a leading `-` excludes. */
function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let current = ''
  let inQuotes = false
  let tokenQuoted = false
  let negated = false
  let started = false
  let start = 0
  let end = 0

  const flush = (at: number) => {
    if (!started) return
    tokens.push({ text: current, quoted: tokenQuoted, negated, start, end: at })
    current = ''
    tokenQuoted = false
    negated = false
    started = false
  }

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]
    if (inQuotes) {
      if (ch === '"') inQuotes = false
      else current += ch
      end = i + 1
      continue
    }
    if (ch === '"') {
      inQuotes = true
      if (!started) {
        tokenQuoted = true
        start = i
      }
      started = true
      end = i + 1
      continue
    }
    if (/\s/.test(ch)) {
      flush(i)
      continue
    }
    if (!started && ch === '-') {
      negated = true
      start = i
      started = true
      end = i + 1
      continue
    }
    if (!started) start = i
    started = true
    current += ch
    end = i + 1
  }
  flush(input.length)
  return tokens
}

const KEY_PATTERN = /^([A-Za-z]+):(.*)$/s

function closestValue(value: string, valid: readonly string[]): string | undefined {
  const lower = value.toLocaleLowerCase()
  const exact = valid.find((v) => v.toLocaleLowerCase() === lower)
  if (exact) return exact
  const prefixed = valid.filter((v) => v.startsWith(lower) || lower.startsWith(v))
  return prefixed.length === 1 ? prefixed[0] : undefined
}

function isFilterKey(name: string): name is FilterKey {
  return (FILTER_KEYS as readonly string[]).includes(name)
}

function isExtraOperator(name: string): name is ExtraOperatorName {
  return (EXTRA_OPERATORS as readonly string[]).includes(name)
}

/** The position of the first unbalanced opening quote, or null. */
function unbalancedQuoteAt(input: string): number | null {
  let open: number | null = null
  for (let i = 0; i < input.length; i += 1) {
    if (input[i] !== '"') continue
    open = open === null ? i : null
  }
  return open
}

export function parseOperatorQuery(input: string, options: ParseOptions = {}): OperatorParseResult {
  const kinds = options.kinds ?? DEFAULT_SEARCH_KINDS
  const hasValues = options.hasValues ?? DEFAULT_HAS_VALUES
  const parsed: ParsedQuery = {
    terms: [],
    phrases: [],
    excluded: [],
    filters: [],
    problems: [],
  }
  const errors: QueryParseError[] = []
  const groups: QueryGroup[] = []
  let group: QueryTerm[] = []

  const pushTerm = (term: string) => {
    if (parsed.terms.length < MAX_FREE_TERMS) parsed.terms.push(term)
  }
  const closeGroup = () => {
    if (group.length > 0) groups.push({ terms: group })
    group = []
  }

  const cleaned = stripControls(input)
  const unbalanced = unbalancedQuoteAt(cleaned)
  if (unbalanced !== null) {
    errors.push({
      code: 'unbalanced-quote',
      message: 'Unbalanced quote',
      start: unbalanced,
      end: cleaned.length,
    })
  }

  const tokens = tokenize(cleaned)
  for (let ti = 0; ti < tokens.length; ti += 1) {
    const token = tokens[ti]
    const range = { start: token.start, end: token.end }

    // QRY-002: exclusions apply to free text only; `-tag:x` excludes the literal text `tag:x`.
    if (token.negated) {
      if (token.text === '') continue
      const kv = KEY_PATTERN.exec(token.text)
      const extra = kv?.[1]?.toLocaleLowerCase()
      if (extra && isExtraOperator(extra)) {
        // PGS-041 extension: the extra operators can be negated.
        group.push({
          type: 'operator',
          name: extra,
          value: (kv?.[2] ?? '').trim(),
          negated: true,
          ...range,
        })
        continue
      }
      parsed.excluded.push(token.text)
      group.push({ type: 'text', value: token.text, negated: true, ...range })
      continue
    }

    // OR is the one divergence from QRY-002, and it is deliberately narrow:
    // the exact uppercase word, unquoted, and only between groups that already
    // have terms. Lowercase `or`, a quoted `"OR"`, and a leading or trailing OR
    // all stay literal search terms.
    const followedByTerm = tokens.slice(ti + 1).some((t) => t.text !== '')
    if (!token.quoted && token.text === 'OR' && group.length > 0 && followedByTerm) {
      closeGroup()
      continue
    }

    const kv = !token.quoted ? KEY_PATTERN.exec(token.text) : null
    const key = kv?.[1]?.toLocaleLowerCase()

    if (kv && key && isFilterKey(key)) {
      const rawValue = kv[2] ?? ''
      if (rawValue === '') {
        // Mid-typing: plain text, no hint.
        pushTerm(token.text)
        group.push({ type: 'text', value: token.text, negated: false, ...range })
        continue
      }
      const value = toAsciiDigits(rawValue)
      if (key === 'tag' || key === 'source') {
        parsed.filters.push({ key, value })
        group.push({ type: 'operator', name: key, value, negated: false, ...range })
        continue
      }
      if (key === 'kind' || key === 'has') {
        const valid = key === 'kind' ? kinds : hasValues
        const canonical = valid.find((v) => v.toLocaleLowerCase() === value.toLocaleLowerCase())
        if (canonical) {
          parsed.filters.push({ key, value: canonical })
          group.push({ type: 'operator', name: key, value: canonical, negated: false, ...range })
        } else {
          parsed.problems.push({
            type: 'invalid-value',
            key,
            value: rawValue,
            suggestion: closestValue(value, valid),
          })
          errors.push({
            code: 'invalid-operator-value',
            message: `"${rawValue}" is not a valid value for "${key}"`,
            ...range,
          })
        }
        continue
      }
      // before / after: strict dates, Arabic-Indic digits folded.
      if (isValidDateValue(value)) {
        parsed.filters.push({ key, value })
        group.push({ type: 'operator', name: key, value, negated: false, ...range })
      } else {
        parsed.problems.push({ type: 'invalid-value', key, value: rawValue })
        errors.push({
          code: 'invalid-operator-value',
          message: `"${rawValue}" is not a date (YYYY-MM-DD)`,
          ...range,
        })
      }
      continue
    }

    if (kv && key && isExtraOperator(key)) {
      const value = (kv[2] ?? '').trim()
      const allowed = OPERATOR_VALUES[key]
      const valid =
        value !== '' &&
        (allowed
          ? allowed.includes(value.toLocaleLowerCase())
          : key === 'due' || key === 'created'
            ? isValidDateExpression(value)
            : true)
      if (!valid) {
        errors.push({
          code: 'invalid-operator-value',
          message:
            value === ''
              ? `Operator "${key}" needs a value`
              : `"${value}" is not a valid value for "${key}"`,
          ...range,
        })
        continue
      }
      group.push({
        type: 'operator',
        name: key,
        value: allowed ? value.toLocaleLowerCase() : value,
        negated: false,
        ...range,
      })
      continue
    }

    if (kv && key) {
      // Unknown key: searched as text, plus a hint (QRY-002 rule 6).
      parsed.problems.push({ type: 'unknown-key', key, text: token.text })
      pushTerm(token.text)
      group.push({ type: 'text', value: token.text, negated: false, ...range })
      continue
    }

    if (token.quoted) {
      if (token.text.trim() !== '') parsed.phrases.push(token.text)
      group.push({ type: 'phrase', value: token.text, negated: false, ...range })
      continue
    }

    pushTerm(token.text)
    group.push({ type: 'text', value: token.text, negated: false, ...range })
  }

  closeGroup()
  return { ast: { groups }, errors, parsed }
}

/** QRY-002's shape, so the search executor has exactly one input type. */
export function toParsedQuery(result: OperatorParseResult): ParsedQuery {
  return result.parsed
}

/** A tag operator's value without the leading '#', so `tag:#bio` and `tag:bio` agree. */
export function tagValue(term: QueryTerm): string | null {
  if (term.type !== 'operator' || term.name !== 'tag') return null
  return term.value.replace(/^#/, '')
}

/** A tag operator matches the exact tag and all of its descendants (PGS-041 rule 2). */
export function tagMatches(term: QueryTerm, tagName: string): boolean {
  const wanted = tagValue(term)
  if (wanted === null) return false
  const lower = wanted.toLocaleLowerCase()
  const candidate = tagName.toLocaleLowerCase()
  return candidate === lower || candidate.startsWith(`${lower}/`)
}
