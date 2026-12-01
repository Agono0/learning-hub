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
 */

/** The 18 result kinds of /api/search (17 database kinds plus `task`), mirrored from
 * apps/web/src/lib/search-kinds.ts so core never imports app code. Kept honest by tests. */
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

/** Values `has:` accepts today. Each one needs a per-kind column check before the server applies it. */
export const DEFAULT_HAS_VALUES = ['file', 'highlight', 'link'] as const

/** All recognized filter keys, in the order the help popover lists them. */
export const FILTER_KEYS = ['tag', 'kind', 'source', 'before', 'after', 'has'] as const
export type FilterKey = (typeof FILTER_KEYS)[number]

/** Free-text prefix terms keep the historical cap; filters, phrases and exclusions are uncapped. */
export const MAX_FREE_TERMS = 6

export type SearchFilter =
  | { key: 'tag'; value: string }
  | { key: 'kind'; value: string }
  | { key: 'source'; value: string }
  | { key: 'before'; value: string }
  | { key: 'after'; value: string }
  | { key: 'has'; value: string }

export type ParseProblem =
  /** `foo:bar`: not a known key. `text` is the whole token, which is searched as plain text. */
  | { type: 'unknown-key'; key: string; text: string }
  /** `before:yesterday` or `kind:cats`: known key, unusable value. `suggestion` is the closest
   * valid value when one is obvious (a case-insensitive or prefix match), else undefined. */
  | { type: 'invalid-value'; key: FilterKey; value: string; suggestion?: string }

export interface ParsedQuery {
  /** Free-text prefix terms, at most MAX_FREE_TERMS. */
  terms: string[]
  /** Quoted free-text parts, each one FTS phrase. */
  phrases: string[]
  /** Words with a leading minus, without the minus. */
  excluded: string[]
  /** Recognized, valid filters in the order they were typed. */
  filters: SearchFilter[]
  /** Hints for the UI line under the box. */
  problems: ParseProblem[]
}

export interface ParseOptions {
  /** Valid `kind:` values; defaults to the 18 search kinds. */
  kinds?: readonly string[]
  /** Valid `has:` values; defaults to file/highlight/link. */
  hasValues?: readonly string[]
}

/** One lexical token: `quoted` marks a part wrapped in double quotes, `negated` a leading minus. */
interface Token {
  text: string
  quoted: boolean
  negated: boolean
}

/**
 * Convert Eastern Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits to ASCII. Applied to
 * date values so `before:٢٠٢٦-٠١-٠١` parses like `before:2026-01-01` (spec's proposal, adopted).
 */
export function toAsciiDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, (ch) => {
    const code = ch.codePointAt(0) ?? 0
    // ٠-٩ are U+0660..U+0669, ۰-۹ are U+06F0..U+06F9; both blocks are ten consecutive digits.
    const digit = code >= 0x06f0 ? code - 0x06f0 : code - 0x0660
    return String(digit)
  })
}

/** Replace control characters with spaces, the same cleaning `searchAll` applies before FTS. */
function stripControls(input: string): string {
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\x00-\x1F\x7F]/g, ' ')
}

/**
 * Split the cleaned input into tokens. A double quote toggles a quoted span; a quoted span may
 * follow a `key:` prefix (`tag:"deep work"` is one token). Quotes elsewhere are dropped, matching
 * today's behavior of stripping them. A leading `-` on an unquoted word marks an exclusion.
 */
function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let current = ''
  let inQuotes = false
  let tokenQuoted = false
  let negated = false
  let started = false

  const flush = () => {
    if (!started) return
    const text = current
    tokens.push({ text, quoted: tokenQuoted, negated })
    current = ''
    tokenQuoted = false
    negated = false
    started = false
  }

  for (const ch of input) {
    if (inQuotes) {
      if (ch === '"') {
        inQuotes = false
      } else {
        current += ch
      }
      continue
    }
    if (ch === '"') {
      inQuotes = true
      // A quote at the very start makes the token a phrase; a quote after a `key:` prefix stays a
      // filter token whose value happened to be quoted (`tag:"deep work"`).
      if (!started) tokenQuoted = true
      started = true
      continue
    }
    if (/\s/.test(ch)) {
      flush()
      continue
    }
    if (!started && ch === '-') {
      negated = true
      started = true
      continue
    }
    started = true
    current += ch
  }
  flush()
  return tokens
}

/** A strict YYYY-MM-DD check: shape plus a real calendar day (2026-02-30 is not a date). */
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

/** The closest valid value for a hint: exact ignoring case, then a unique prefix match. */
function closestValue(value: string, valid: readonly string[]): string | undefined {
  const lower = value.toLocaleLowerCase()
  const exact = valid.find((v) => v.toLocaleLowerCase() === lower)
  if (exact) return exact
  const prefixed = valid.filter((v) => v.startsWith(lower) || lower.startsWith(v))
  return prefixed.length === 1 ? prefixed[0] : undefined
}

const KEY_PATTERN = /^([A-Za-z]+):(.*)$/s

/**
 * Parse one query line into free-text terms, phrases, exclusions, filters and problems.
 * Pure and total: any string parses, never throws, so the route can call it on raw input.
 */
export function parseSearchQuery(input: string, options: ParseOptions = {}): ParsedQuery {
  const kinds = options.kinds ?? DEFAULT_SEARCH_KINDS
  const hasValues = options.hasValues ?? DEFAULT_HAS_VALUES
  const out: ParsedQuery = { terms: [], phrases: [], excluded: [], filters: [], problems: [] }

  for (const token of tokenize(stripControls(input))) {
    // Exclusions apply to free text only; a `-` before a filter word keeps the whole word as
    // excluded literal text (see the module's documented decisions).
    if (token.negated) {
      if (token.text !== '') out.excluded.push(token.text)
      continue
    }

    const kv = !token.quoted ? KEY_PATTERN.exec(token.text) : null
    const key = kv?.[1]?.toLocaleLowerCase() as FilterKey | undefined
    const isKnownKey = key !== undefined && (FILTER_KEYS as readonly string[]).includes(key)

    if (kv && key && isKnownKey) {
      const rawValue = kv[2] ?? ''
      if (rawValue === '') {
        // Mid-typing (`tag:` with nothing yet): plain text, no red hint (documented decision).
        pushTerm(out, token.text)
        continue
      }
      const value = toAsciiDigits(rawValue)
      switch (key) {
        case 'tag':
        case 'source':
          out.filters.push({ key, value })
          break
        case 'kind': {
          const canonical = kinds.find((k) => k.toLocaleLowerCase() === value.toLocaleLowerCase())
          if (canonical) {
            out.filters.push({ key, value: canonical })
          } else {
            out.problems.push({
              type: 'invalid-value',
              key,
              value: rawValue,
              suggestion: closestValue(value, kinds),
            })
          }
          break
        }
        case 'has': {
          const canonical = hasValues.find(
            (v) => v.toLocaleLowerCase() === value.toLocaleLowerCase(),
          )
          if (canonical) {
            out.filters.push({ key, value: canonical })
          } else {
            out.problems.push({
              type: 'invalid-value',
              key,
              value: rawValue,
              suggestion: closestValue(value, hasValues),
            })
          }
          break
        }
        case 'before':
        case 'after':
          if (isValidDateValue(value)) {
            out.filters.push({ key, value })
          } else {
            out.problems.push({ type: 'invalid-value', key, value: rawValue })
          }
          break
      }
      continue
    }

    if (kv && key && !isKnownKey) {
      // Unknown key: searched as text, exactly as today, plus a hint (rule 6).
      out.problems.push({ type: 'unknown-key', key, text: token.text })
      pushTerm(out, token.text)
      continue
    }

    if (token.quoted) {
      if (token.text.trim() !== '') out.phrases.push(token.text)
      continue
    }
    pushTerm(out, token.text)
  }
  return out
}

/** Add a free-text term under the cap; extras are dropped, as the route always did. */
function pushTerm(out: ParsedQuery, term: string): void {
  if (out.terms.length < MAX_FREE_TERMS) out.terms.push(term)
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
