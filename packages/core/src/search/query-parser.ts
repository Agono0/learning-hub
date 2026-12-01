/**
 * Search operator parser (spec 04.02 PGS-041).
 *
 * Turns a query string into a typed AST plus typed errors. The parser never
 * throws (rule 7): every failure is a `QueryParseError` with the character
 * range the UI underlines, and the rest of the query still parses.
 *
 * Grammar, in words:
 *   query   := group (OR group)*
 *   group   := term+                      implicit AND
 *   term    := ['-'] (operator | phrase | word)
 *   operator:= name ':' value
 *   phrase  := '"' ... '"'                spaces and ':' are literal inside
 *
 * Positions are JavaScript string indices (UTF-16 code units). Arabic is
 * BMP text, so an index is one character; the page underlines with the same
 * string it sent, so its slicing always agrees with these ranges.
 */

export type OperatorName = 'tag' | 'path' | 'title' | 'in' | 'has' | 'due' | 'is' | 'created'

export const OPERATORS: readonly OperatorName[] = [
  'tag',
  'path',
  'title',
  'in',
  'has',
  'due',
  'is',
  'created',
]

/** Values each enum-style operator accepts; other operators take free text. */
export const OPERATOR_VALUES: Partial<Record<OperatorName, readonly string[]>> = {
  in: ['comments', 'files', 'pages', 'rows'],
  has: ['attachment', 'link', 'tag'],
  is: ['unchecked', 'checked', 'archived', 'published'],
}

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
  'unbalanced-quote' | 'unknown-operator' | 'empty-operator-value' | 'unknown-operator-value'

export interface QueryParseError extends TermRange {
  code: QueryErrorCode
  message: string
}

export interface ParseResult {
  ast: SearchAst
  errors: QueryParseError[]
}

const WORD_STOP = /[\s"]/

function isOperatorName(name: string): name is OperatorName {
  return (OPERATORS as readonly string[]).includes(name)
}

/** Splits `name:value` at the first colon when the prefix is a bare word. */
function splitOperator(token: string): { name: string; value: string } | null {
  const at = token.indexOf(':')
  if (at <= 0) return null
  const name = token.slice(0, at)
  if (!/^[a-zA-Z]+$/.test(name)) return null
  return { name, value: token.slice(at + 1) }
}

export function parseSearchQuery(input: string): ParseResult {
  const errors: QueryParseError[] = []
  const groups: QueryGroup[] = []
  let current: QueryTerm[] = []
  let i = 0

  const pushTerm = (term: QueryTerm) => {
    current.push(term)
  }
  const breakGroup = () => {
    if (current.length > 0) groups.push({ terms: current })
    current = []
  }

  while (i < input.length) {
    if (/\s/.test(input[i])) {
      i += 1
      continue
    }

    const start = i
    let negated = false
    if (input[i] === '-' && i + 1 < input.length && !/\s/.test(input[i + 1])) {
      negated = true
      i += 1
    }

    // Quoted phrase: spaces and ':' inside are literal (rule 3).
    if (input[i] === '"') {
      const close = input.indexOf('"', i + 1)
      if (close === -1) {
        errors.push({
          code: 'unbalanced-quote',
          message: 'Unbalanced quote',
          start,
          end: input.length,
        })
        i = input.length
        break
      }
      pushTerm({
        type: 'phrase',
        value: input.slice(i + 1, close),
        negated,
        start,
        end: close + 1,
      })
      i = close + 1
      continue
    }

    // Bare word up to whitespace or a quote.
    let end = i
    while (end < input.length && !WORD_STOP.test(input[end])) end += 1
    const token = input.slice(i, end)
    i = end

    if (token === 'OR') {
      breakGroup()
      continue
    }

    const op = splitOperator(token)
    if (op) {
      if (!isOperatorName(op.name)) {
        errors.push({
          code: 'unknown-operator',
          message: `Unknown operator "${op.name}"`,
          start,
          end: end,
        })
        // Report the error, keep the text searchable (rule 7: never throw).
        pushTerm({ type: 'text', value: token, negated, start, end })
        continue
      }
      // `title:"exact phrase"` — the value may itself be quoted.
      if (op.value === '' && input[i] === '"') {
        const close = input.indexOf('"', i + 1)
        if (close === -1) {
          errors.push({
            code: 'unbalanced-quote',
            message: 'Unbalanced quote',
            start: i,
            end: input.length,
          })
          i = input.length
          break
        }
        pushTerm({
          type: 'operator',
          name: op.name,
          value: input.slice(i + 1, close),
          negated,
          start,
          end: close + 1,
        })
        i = close + 1
        continue
      }
      if (op.value === '') {
        errors.push({
          code: 'empty-operator-value',
          message: `Operator "${op.name}" needs a value`,
          start,
          end,
        })
        continue
      }
      const allowed = OPERATOR_VALUES[op.name]
      if (allowed && !allowed.includes(op.value)) {
        errors.push({
          code: 'unknown-operator-value',
          message: `"${op.value}" is not a valid value for "${op.name}"`,
          start,
          end,
        })
        continue
      }
      pushTerm({ type: 'operator', name: op.name, value: op.value, negated, start, end })
      continue
    }

    pushTerm({ type: 'text', value: token, negated, start, end })
  }

  if (current.length > 0) groups.push({ terms: current })
  return { ast: { groups }, errors }
}

/** A tag operator's value without the leading '#', so `tag:#bio` and `tag:bio` agree. */
export function tagValue(term: QueryTerm): string | null {
  if (term.type !== 'operator' || term.name !== 'tag') return null
  return term.value.replace(/^#/, '')
}

/**
 * A tag operator matches the exact tag and all of its descendants (rule 2);
 * plain text `#bio` never does.
 */
export function tagMatches(term: QueryTerm, tagName: string): boolean {
  const wanted = tagValue(term)
  if (wanted === null) return false
  const lower = wanted.toLocaleLowerCase()
  const candidate = tagName.toLocaleLowerCase()
  return candidate === lower || candidate.startsWith(`${lower}/`)
}
