/**
 * Learning HUB: plural-aware messages (FMT-004, FMT-007).
 *
 * A flat catalog template may contain `{name}` placeholders and ICU-style
 * plural blocks: `{n, plural, one {# item} other {# items}}`. `#` stands for
 * the counted number. No dependency: categories come from Intl.PluralRules.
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
  | { kind: 'number'; name: string; decimals?: number }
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
    const number = /^\s*(\w+)\s*,\s*number(?:\s*,\s*(\d))?\s*$/.exec(inner)
    const head = /^\s*(\w+)\s*,\s*(plural|selectordinal|select)\s*,([\s\S]*)$/.exec(inner)
    if (number) {
      pieces.push({
        kind: 'number',
        name: number[1]!,
        decimals: number[2] === undefined ? undefined : Number(number[2]),
      })
    } else if (head) {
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

/**
 * The percent sign right after a slot: `{pct}%`. The sign belongs to the number, and left outside
 * the isolate it is a neutral mark beside one, which an Arabic line may draw on the far side of
 * the digits. A template without a plural block already folds it (`isolateNumberRuns`).
 */
const UNIT_AFTER = /^([%\u066a])/

/**
 * The text between two slots that makes them one figure: a ratio slash or a range dash, with the
 * whitespace a catalog may put around it. `{done}/{total}` and `{from}-{to}` read as one figure;
 * anything else between two slots is prose and stays two runs.
 */
const JOINED_SLOTS = /^(\s*)([/\u2013-])(\s*)$/

/**
 * A run that is one figure, starting at `pieces[index]`: a number with its percent sign (`{a}%`),
 * or a ratio or range between two numbers (`{a}/{b}`, `{a}-{b}`). Isolating the parts separately is
 * what lets a right-to-left line draw `3/12` as `12/3` and put a percent sign on the far side of its
 * digits. `lead` and `tail` are what is left of the text piece either side of the run, and `skip`
 * is how many pieces the run took.
 */
function joinedRun(
  pieces: Piece[],
  index: number,
  params: Record<string, string | number>,
  writeSlot: (value: string | number) => string,
): { lead: string; body: string; tail: string; skip: number } | undefined {
  const first = pieces[index]
  const between = pieces[index + 1]
  if (first?.kind !== 'arg' || between?.kind !== 'text') return undefined
  const value = params[first.name]
  if (typeof value !== 'number') return undefined
  const ratio = JOINED_SLOTS.exec(between.text)
  if (ratio) {
    const second = pieces[index + 2]
    const other = second?.kind === 'arg' ? params[second.name] : undefined
    // Both halves must be numbers: two words either side of a dash are two runs in any direction,
    // and one isolate around both would reorder them.
    if (typeof other !== 'number') return undefined
    return {
      lead: ratio[1] ?? '',
      body: `${writeSlot(value)}${ratio[2]}${writeSlot(other)}`,
      tail: ratio[3] ?? '',
      skip: 2,
    }
  }
  const unit = UNIT_AFTER.exec(between.text)
  if (!unit) return undefined
  return {
    lead: '',
    body: `${writeSlot(value)}${unit[1]}`,
    tail: between.text.slice(unit[1]!.length),
    skip: 1,
  }
}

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
  numberOptions?: Intl.NumberFormatOptions,
): string {
  const iso = (text: string): string => (isolateValues ? isolate(text) : text)
  let out = ''
  for (let index = 0; index < pieces.length; index += 1) {
    const piece = pieces[index]!
    if (piece.kind === 'text') {
      out +=
        counted === undefined
          ? piece.text
          : piece.text.replace(/#/g, (hash, offset: number) => {
              // `#` is the counted number inside a plural case, but `#{tag}` is a literal hash in
              // front of a placeholder - the catalogs write tag labels that way. The parser hands
              // the `#` and the `{tag}` over as two pieces, so the hash to leave alone is either
              // followed by `{` in this piece or is its last character with an argument next
              // (#2987).
              const next = piece.text[offset + 1]
              const literal =
                next === '{' || (next === undefined && pieces[index + 1]?.kind === 'arg')
              return literal
                ? hash
                : iso(write ? write(counted) : formatNumber(counted, locale, undefined, numerals))
            })
    } else if (piece.kind === 'arg') {
      // A run is one figure: a number with its percent sign, or a ratio or range between two
      // numbers. Isolating the parts separately leaves neutral marks beside isolates, and in a
      // right-to-left sentence the bidi algorithm then draws them in the opposite order - 3/12 as
      // 12/3, a percent sign on the far side of its digits. Only at the message level: inside a
      // plural case the text piece belongs to the counted-number substitution, which owns its `#`.
      const run =
        counted === undefined ? joinedRun(pieces, index, params, write ?? String) : undefined
      if (run) {
        out += run.lead + iso(run.body) + run.tail
        index += run.skip
        continue
      }
      const value = params[piece.name]
      if (value === undefined) out += piece.raw
      else if (inBlock && typeof value === 'number')
        out += iso(write ? write(value) : formatNumber(value, locale, undefined, numerals))
      else out += iso(String(value))
    } else if (piece.kind === 'number') {
      // A fixed-decimal quantity (a rate, a score, a progress figure). The number is written by the
      // formatter, so the digits and the decimal mark follow the locale and the reader's numerals
      // preference instead of the call site's own toFixed.
      const value = params[piece.name]
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new MessageSyntaxError(
          `number {${piece.name}} needs a finite number, got ${describe(value)}` +
            (key === undefined ? '' : `, in key ${key}`),
        )
      }
      const decimals = piece.decimals
      out += iso(
        decimals === undefined
          ? write
            ? write(value)
            : formatNumber(value, locale, numberOptions, numerals)
          : formatNumber(
              value,
              locale,
              {
                ...numberOptions,
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
              },
              numerals,
            ),
      )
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
              numberOptions,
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
          : render(
              parse(chosen),
              params,
              locale,
              n,
              numerals,
              true,
              key,
              write,
              isolateValues,
              numberOptions,
            )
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
  numberOptions?: Intl.NumberFormatOptions,
): string {
  let pieces: Piece[]
  try {
    pieces = parse(template)
  } catch {
    return template
  }
  return render(
    pieces,
    params,
    locale,
    undefined,
    numerals,
    false,
    key,
    write,
    isolateValues,
    numberOptions,
  )
}

/**
 * True when the template carries a structured block the plain path cannot render: a plural,
 * selectordinal, select or number block.
 */
export function hasPlural(template: string): boolean {
  return /\{\s*\w+\s*,\s*(plural|selectordinal|select|number)\s*,/.test(template)
}
