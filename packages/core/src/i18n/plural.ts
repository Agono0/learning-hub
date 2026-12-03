/**
 * Learning HUB: plural-aware messages (FMT-004, FMT-007).
 *
 * A flat catalog template may contain `{name}` placeholders and ICU-style
 * plural blocks: `{n, plural, one {# item} other {# items}}`. `#` stands for
 * the counted number. No dependency: categories come from Intl.PluralRules.
 */
import { isolate } from './isolate'

export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other'

const ALL_CATEGORIES: readonly PluralCategory[] = ['zero', 'one', 'two', 'few', 'many', 'other']

/** CLDR plural category for a number in a locale. */
export function pluralCategory(locale: string, n: number): PluralCategory {
  return new Intl.PluralRules(locale).select(n) as PluralCategory
}

type Piece =
  | { kind: 'text'; text: string }
  | { kind: 'arg'; name: string; raw: string }
  | { kind: 'plural'; name: string; cases: Map<string, string> }

class MessageSyntaxError extends Error {}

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
    const head = /^\s*(\w+)\s*,\s*plural\s*,([\s\S]*)$/.exec(inner)
    if (head) {
      pieces.push({ kind: 'plural', name: head[1]!, cases: parseCases(head[2]!) })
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
    const { name, cases } = piece
    if (!cases.has('other')) problems.push(`plural ${name} has no other case`)
    for (const selector of cases.keys()) {
      if (!ALL_CATEGORIES.includes(selector as PluralCategory) && !/^=\d+$/.test(selector)) {
        problems.push(`plural ${name} has unknown case ${selector}`)
      }
    }
    if (base === 'ar') {
      for (const category of ALL_CATEGORIES) {
        if (!cases.has(category)) problems.push(`plural ${name} is missing ${category}`)
      }
    }
  }
  return problems
}

function render(
  pieces: Piece[],
  params: Record<string, string | number>,
  locale: string,
  counted?: number,
  isolateValues = false,
): string {
  const value = (text: string): string => (isolateValues ? isolate(text) : text)
  let out = ''
  for (const piece of pieces) {
    if (piece.kind === 'text') {
      out += counted === undefined ? piece.text : piece.text.replace(/#/g, value(String(counted)))
    } else if (piece.kind === 'arg') {
      const arg = params[piece.name]
      out += arg === undefined ? piece.raw : value(String(arg))
    } else {
      const value = params[piece.name]
      const n = typeof value === 'number' ? value : Number(value)
      if (value === undefined || !Number.isFinite(n)) {
        out += `{${piece.name}}`
        continue
      }
      const chosen =
        piece.cases.get(`=${n}`) ??
        piece.cases.get(pluralCategory(locale, n)) ??
        piece.cases.get('other')
      out += chosen === undefined ? '' : render(parse(chosen), params, locale, n, isolateValues)
    }
  }
  return out
}

/** Renders a template. A template that fails to parse is returned unchanged. */
export function formatMessage(
  template: string,
  params: Record<string, string | number>,
  locale: string,
  options: { isolate?: boolean } = {},
): string {
  let pieces: Piece[]
  try {
    pieces = parse(template)
  } catch {
    return template
  }
  return render(pieces, params, locale, undefined, options.isolate === true)
}

/** True when the template contains an ICU-style plural block. */
export function hasPlural(template: string): boolean {
  return /\{\s*\w+\s*,\s*plural\s*,/.test(template)
}
