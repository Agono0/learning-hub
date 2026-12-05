/**
 * Learning HUB: plural-aware messages (FMT-004, FMT-007).
 *
 * A flat catalog template may contain `{name}` placeholders and ICU-style
 * plural blocks: `{n, plural, one {# item} other {# items}}`. `#` stands for
 * the counted number. No dependency: categories come from Intl.PluralRules.
 *
 * A `#` that begins a placeholder (`#{tag}`) is not a count and is left alone:
 * substituting it would turn a tag into a number, silently. ICU's apostrophe
 * quoting is not implemented here, so `'#'` does not print a hash; a literal
 * hash inside a plural case has to stay outside the block instead.
 */
import { isolate } from './isolate'

import { formatNumber, type NumeralPreference } from './format-options'

export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

/** The three ICU block kinds this renderer understands. */
export type BlockKind = 'plural' | 'selectordinal' | 'select'

const ALL_CATEGORIES: readonly PluralCategory[] = ['zero', 'one', 'two', 'few', 'many', 'other']

/** CLDR plural category for a number in a locale. */
export function pluralCategory(locale: string, n: number): PluralCategory {
  return new Intl.PluralRules(locale).select(n) as PluralCategory
}

type Piece =
  | { kind: 'text'; text: string }
  | { kind: 'arg'; name: string; raw: string }
  | { kind: 'plural'; block: BlockKind; name: string; cases: Map<string, string> }

class MessageSyntaxError extends Error {}

/** Names what actually arrived, so the error is usable at the call site. */
function describe(value: unknown): string {
  if (value === undefined) return 'nothing'
  if (typeof value === 'string') return `the string ${JSON.stringify(value)}`
  if (typeof value === 'number') return String(value)
  return typeof value
}

/** Index of the brace that closes the one opened at `open`. */
function closingBrace(src: string, open: number): number {
  let depth = 0
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') {
      depth--
      if (depth === 0) return i
    }
  }
  throw new MessageSyntaxError('unbalanced braces')
}

function parseCases(body: string): Map<string, string> {
  const cases = new Map<string, string>()
  let i = 0
  while (i < body.length) {
    while (i < body.length && /\s/.test(body[i]!)) i++
    if (i >= body.length) break
    const start = i
    while (i < body.length && !/[\s{]/.test(body[i]!)) i++
    const selector = body.slice(start, i)
    while (i < body.length && /\s/.test(body[i]!)) i++
    if (!selector || body[i] !== '{') throw new MessageSyntaxError('plural case without a block')
    const end = closingBrace(body, i)
    if (cases.has(selector)) throw new MessageSyntaxError(`duplicate plural case ${selector}`)
    cases.set(selector, body.slice(i + 1, end))
    i = end + 1
  }
  return cases
}

function parse(template: string): Piece[] {
  const pieces: Piece[] = []
  let text = ''
  let i = 0
  while (i < template.length) {
    const ch = template[i]!
    if (ch === '}') throw new MessageSyntaxError('unbalanced braces')
    if (ch !== '{') {
      text += ch
      i++
      continue
    }
    const end = closingBrace(template, i)
    const inner = template.slice(i + 1, end)
    if (text) pieces.push({ kind: 'text', text })
    text = ''
    const head = /^\s*(\w+)\s*,\s*(plural|selectordinal|select)\s*,([\s\S]*)$/.exec(inner)
    if (head) {
      pieces.push({
        kind: 'plural',
        block: head[2] as BlockKind,
        name: head[1]!,
        cases: parseCases(head[3]!),
      })
    } else if (/^\w+$/.test(inner)) {
      pieces.push({ kind: 'arg', name: inner, raw: `{${inner}}` })
    } else {
      throw new MessageSyntaxError('unsupported placeholder')
    }
    i = end + 1
  }
  if (text) pieces.push({ kind: 'text', text })
  return pieces
}

/**
 * Problems with a template for a locale; an empty array means valid.
 * `other` is required everywhere; Arabic templates need all six categories.
 */
export function validateMessage(locale: string, template: string): string[] {
  let pieces: Piece[]
  try {
    pieces = parse(template)
  } catch (error) {
    return [error instanceof MessageSyntaxError ? error.message : 'invalid message']
  }
  const problems: string[] = []
  const base = locale.split('-')[0]!.toLowerCase()
  for (const piece of pieces) {
    if (piece.kind !== 'plural') continue
    const { name, cases, block } = piece
    if (!cases.has('other')) problems.push(`${block} ${name} has no other case`)
    for (const selector of cases.keys()) {
      if (!ALL_CATEGORIES.includes(selector as PluralCategory) && !/^=\d+$/.test(selector)) {
        problems.push(`${block} ${name} has unknown case ${selector}`)
      }
    }
    if (base === 'ar' && block === 'plural') {
      for (const category of ALL_CATEGORIES) {
        if (!cases.has(category)) problems.push(`plural ${name} is missing ${category}`)
      }
    }
  }
  return problems
}

/** Writes one number into a message. Left out, a number is written with String(), as it always was. */
export type WriteNumber = (n: number) => string

function render(
  pieces: Piece[],
  params: Record<string, string | number>,
  locale: string,
  counted?: number,
  numerals?: NumeralPreference | string | null,
  inBlock = false,
  key?: string,
  write?: (value: string | number) => string,
  isolateValues = false,
): string {
  const iso = (text: string): string => (isolateValues ? isolate(text) : text)
  let out = ''
  for (const [index, piece] of pieces.entries()) {
    if (piece.kind === 'text') {
      // A `#` that begins a placeholder (`#{tag}`) is a literal hash, not the count. The parser
      // splits that into a text piece ending in `#` followed by an argument piece, so the one to
      // protect is the trailing hash of a text piece whose neighbour is an argument.
      const startsPlaceholder = pieces[index + 1]?.kind === 'arg' && piece.text.endsWith('#')
      const text = startsPlaceholder ? `${piece.text.slice(0, -1)}\u0000` : piece.text
      out +=
        counted === undefined
          ? piece.text
          : text
              .replace(
                /#/g,
                iso(write ? write(counted) : formatNumber(counted, locale, undefined, numerals)),
              )
              .replace(/\u0000/g, '#')
    } else if (piece.kind === 'arg') {
      const value = params[piece.name]
      if (value === undefined) out += piece.raw
      else if (inBlock && typeof value === 'number')
        out += iso(write ? write(value) : formatNumber(value, locale, undefined, numerals))
      else out += iso(String(value))
    } else if (piece.block === 'select') {
      const chosen = piece.cases.get(String(params[piece.name])) ?? piece.cases.get('other')
      out +=
        chosen === undefined
          ? ''
          : render(
              parse(chosen),
              params,
              locale,
              undefined,
              numerals,
              true,
              key,
              write,
              isolateValues,
            )
    } else {
      const value = params[piece.name]
      // A plural or selectordinal argument is a number or nothing. A pre-formatted
      // string ("5,000") cannot select a category, and printing the placeholder
      // instead would hide the caller's mistake behind a message that looks
      // translated (FMT-004 rule 3).
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        // The key is what makes this locatable: a crash report that names the catalog key is a
        // one-line fix, and the value says which of the callers handed the wrong thing.
        throw new MessageSyntaxError(
          `${piece.block} {${piece.name}} needs a finite number, got ${describe(value)}` +
            (key === undefined ? '' : `, in key ${key}`),
        )
      }
      const n = value
      const category =
        piece.block === 'selectordinal'
          ? new Intl.PluralRules(locale, { type: 'ordinal' }).select(n)
          : pluralCategory(locale, n)
      const chosen =
        piece.cases.get(`=${n}`) ?? piece.cases.get(category) ?? piece.cases.get('other')
      out +=
        chosen === undefined
          ? ''
          : render(parse(chosen), params, locale, n, numerals, true, key, write, isolateValues)
    }
  }
  return out
}

/** Renders a template. A template that fails to parse is returned unchanged. */
export function formatMessage(
  template: string,
  params: Record<string, string | number>,
  locale: string,
  numerals?: NumeralPreference | string | null,
  key?: string,
  write?: (value: string | number) => string,
  isolateValues = false,
): string {
  let pieces: Piece[]
  try {
    pieces = parse(template)
  } catch {
    return template
  }
  return render(pieces, params, locale, undefined, numerals, false, key, write, isolateValues)
}

/** True when the template contains an ICU-style plural block. */
export function hasPlural(template: string): boolean {
  return /\{\s*\w+\s*,\s*(plural|selectordinal|select)\s*,/.test(template)
}
