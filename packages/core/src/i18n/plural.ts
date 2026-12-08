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
    // A comma between two cases is legal ICU (`one {a}, other {b}`) and this parser used to read it
    // as the first character of the next case name, then fail with "plural case without a block".
    // Accept it and never require it: the house style writes the cases space-separated.
    while (i < body.length && /[\s,]/.test(body[i]!)) i++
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
 * `other` is required on every block; a plural's selectors are the six CLDR categories (an Arabic
 * plural needs all six), while a `select` names its own cases because the caller picks one by value.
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
      if (block === 'select') {
        // A `select` is not a count. ICU's select takes any case name the caller can pass, and
        // `formatMessage` resolves it by string with `other` as the fallback (see `render`), so the
        // CLDR categories say nothing about it: `none` is a case, not a missing plural category.
        // What a catalog may write is a bare word, which is the shape the caller's value has.
        if (!/^[A-Za-z_][\w-]*$/.test(selector)) {
          problems.push(`select ${name} has unknown case ${selector}`)
        }
        continue
      }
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

/** The slot with its percent sign, when this one starts that run, and the text left after the sign. */
function unitRun(
  pieces: Piece[],
  index: number,
  params: Record<string, string | number>,
  writeSlot: (value: string | number) => string,
): { body: string; tail: string } | undefined {
  const first = pieces[index]
  const between = pieces[index + 1]
  if (first?.kind !== 'arg' || between?.kind !== 'text') return undefined
  const value = params[first.name]
  if (typeof value !== 'number') return undefined
  const unit = UNIT_AFTER.exec(between.text)
  if (!unit) return undefined
  return { body: `${writeSlot(value)}${unit[1]}`, tail: between.text.slice(unit[1]!.length) }
}

/**
 * The text between two slots that makes them one run: a ratio slash or a range dash, with the
 * whitespace a catalog may put around it. `{done}/{total}` and `{from}-{to}` both read as one
 * figure; anything else between two slots is prose and stays two runs.
 */
const JOINED_SLOTS = /^(\s*)([/\u2013-])(\s*)$/

/**
 * The slot after a joined pair, when this one starts a run: `{a}/{b}`, `{a} - {b}`, `{a}-{b}`.
 * Both slots must be numbers, because two words either side of a dash are two runs in any
 * direction and folding them would reorder them.
 */
function joinedSlots(
  pieces: Piece[],
  index: number,
  params: Record<string, string | number>,
  first: string,
): { lead: string; trail: string; separator: string; name: string } | undefined {
  const between = pieces[index + 1]
  const second = pieces[index + 2]
  if (between?.kind !== 'text' || second?.kind !== 'arg') return undefined
  const match = JOINED_SLOTS.exec(between.text)
  if (!match) return undefined
  if (typeof params[first] !== 'number' || typeof params[second.name] !== 'number') return undefined
  return {
    lead: match[1] ?? '',
    trail: match[3] ?? '',
    separator: match[2] ?? '',
    name: second.name,
  }
}

function render(
  pieces: Piece[],
  params: Record<string, string | number>,
  locale: string,
  counted?: number,
  numerals?: NumeralPreference | string | null,
  // The recursive calls still thread this flag: a plural case renders its pieces with it set. Nothing
  // reads it any more, because a number is written the same way on both paths now (#7395).
  _inBlock = false,
  key?: string,
  write?: (value: string | number) => string,
  isolateValues = false,
  numberOptions?: Intl.NumberFormatOptions,
): string {
  const iso = (text: string): string => (isolateValues ? isolate(text) : text)
  /**
   * One slot as it is written into the message, so a joined pair writes its halves the same way.
   *
   * A number goes through the formatter on both paths. The flat path used to write `String(value)`,
   * so `{n}` in a template with no block printed Latin digits beside a plural message that printed
   * Arabic-Indic ones for the same reader and the same numerals preference, and a caller's own
   * `write` was ignored whenever its template carried no block (#7395). A string is never touched:
   * a value that carries its own digits (`1MB`, a version, a date the caller already formatted)
   * stays exactly as written.
   */
  const slot = (value: string | number): string =>
    typeof value === 'number'
      ? write
        ? write(value)
        : formatNumber(value, locale, undefined, numerals)
      : String(value)
  const written = (name: string): string => slot(params[name] as string | number)
  /**
   * A text piece as it lands in the message. Inside a plural case `#` is the counted number; a
   * piece the fold only partly consumed keeps the same substitution on what is left of it.
   */
  const textOut = (text: string, next?: Piece): string =>
    counted === undefined
      ? text
      : text.replace(/#/g, (hash, offset: number) => {
          // `#` is the counted number inside a plural case, but `#{tag}` is a literal hash in
          // front of a placeholder - the catalogs write tag labels that way. The parser hands
          // the `#` and the `{tag}` over as two pieces, so the hash to leave alone is either
          // followed by `{` in this piece or is its last character with an argument next
          // (#2987).
          const after = text[offset + 1]
          const literal = after === '{' || (after === undefined && next?.kind === 'arg')
          return literal
            ? hash
            : iso(write ? write(counted) : writeCounted(counted, locale, numerals))
        })
  let out = ''
  for (let index = 0; index < pieces.length; index += 1) {
    const piece = pieces[index]!
    if (piece.kind === 'text') {
      out += textOut(piece.text, pieces[index + 1])
    } else if (piece.kind === 'arg') {
      // A ratio is one run. Isolating each slot on its own put two neutral objects either side of
      // a slash, and in a right-to-left sentence the bidi algorithm drew them in the opposite
      // order: `{done}/{total}` painted 3/12 as 12/3 on the courses card and the continue hero.
      // A template without a plural block already folds the pair (isolateNumberRuns); this is the
      // same rule on the plural path, which every `{total, plural, ...}` message takes.
      const joined = joinedSlots(pieces, index, params, piece.name)
      if (joined && params[piece.name] !== undefined) {
        // A percent sign right after the pair belongs to the number it follows, so it goes inside
        // the same run: `{done}/{total}%` is one figure, not a figure and a stray mark beside it.
        const after = pieces[index + 3]
        // Read the text once: `after` is a Piece, and only its text arm has `text`. Written as
        // `after?.text` this line was a standing TS2339 on main, so the file did not typecheck.
        const afterText = after !== undefined && after.kind === 'text' ? after.text : ''
        const sign = UNIT_AFTER.exec(afterText)
        const signText = sign ? (sign[1] ?? '') : ''
        const rest = sign ? afterText.slice(signText.length) : ''
        out +=
          joined.lead +
          iso(`${written(piece.name)}${joined.separator}${written(joined.name)}${signText}`) +
          joined.trail +
          rest
        index += sign ? 3 : 2
        continue
      }
      // A percent sign is part of the number it follows. Isolating the number alone leaves the sign
      // outside the isolate, where it is a neutral mark beside one and an Arabic line can draw it on
      // the far side of the digits. Only at the message level: inside a plural case the text piece
      // belongs to the counted-number substitution, which owns its own `#`.
      // The slot writer, not `String`: a `{n}%` on the flat path is the same figure a `#%` is.
      const unit = unitRun(pieces, index, params, slot)
      if (unit) {
        out += iso(unit.body) + textOut(unit.tail, pieces[index + 2])
        index += 1
        continue
      }
      const value = params[piece.name]
      if (value === undefined) out += piece.raw
      else out += iso(written(piece.name))
    } else if (piece.kind === 'number') {
      // A fixed-decimal quantity (a rate, a score, a progress figure). The number is written by the
      // formatter, so the digits and the decimal mark follow the locale and the reader's numerals
      // preference instead of the call site's own toFixed.
      const value = params[piece.name]
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        // A missing or non-finite number writes nothing rather than throwing (#5891). Throwing
        // here blanked the whole surface in Arabic while English rendered the same payload, so a
        // partial response left one language white and the other fine. The sentence around the
        // number still reaches the reader; only the figure is absent.
        continue
      }
      const decimals = piece.decimals
      const formatted =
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
            )
      // A percent sign written after the slot belongs to the number it follows, the same rule the
      // plain slot takes: `{pct, number, 0}%` is one figure. This branch wrote the number and left
      // the sign to the next text piece, so the sign fell outside the isolate (#5057).
      const afterNumber = pieces[index + 1]
      const afterNumberText =
        afterNumber !== undefined && afterNumber.kind === 'text' ? afterNumber.text : ''
      const numberSign = UNIT_AFTER.exec(afterNumberText)
      if (numberSign) {
        const signText = numberSign[1] ?? ''
        out +=
          iso(`${formatted}${signText}`) +
          textOut(afterNumberText.slice(signText.length), pieces[index + 2])
        index += 1
      } else {
        out += iso(formatted)
      }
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
      const finite = typeof value === 'number' && Number.isFinite(value)
      // A count that is missing or not a number must never throw (#5891). The reader still gets a
      // sentence: the `other` form is the one every locale defines, and the counted number is left
      // out of it rather than replaced by a zero or a NaN. A caller that hands a pre-formatted
      // string ("5,000") gets the sentence without its figure, which is visible in the frame and
      // fixable at the call site, instead of a blank page in one language only.
      const n = finite ? (value as number) : undefined
      const category =
        n === undefined
          ? 'other'
          : piece.block === 'selectordinal'
            ? new Intl.PluralRules(locale, { type: 'ordinal' }).select(n)
            : pluralCategory(locale, n)
      const chosenRaw =
        n === undefined
          ? (piece.cases.get('other') ?? [...piece.cases.values()][0])
          : (piece.cases.get(`=${n}`) ?? piece.cases.get(category) ?? piece.cases.get('other'))
      // Without a count there is no figure for `#` to stand in for, and printing a bare hash would
      // be worse than printing nothing. `#{tag}` keeps its hash: that one is a literal.
      const chosen =
        n === undefined && chosenRaw !== undefined ? chosenRaw.replace(/#(?!\{)/g, '') : chosenRaw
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

/**
 * The digits a message's own numbers are written in.
 *
 * One rule for both paths: a number in a message follows the reader's stored numerals preference,
 * and with no preference it is written the way it always was - plain digits, no grouping - which is
 * what the translator's `write` does for a flat message. The counted value used to fall back to
 * `formatNumber(counted, locale, ...)` instead, so a plural message called directly printed the
 * locale's digits (Arabic-Indic for `ar`) while the same message through the translator printed
 * Latin ones: which function the caller reached decided the digits, not the preference.
 */
function writeCounted(
  counted: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string {
  return numerals === undefined ? String(counted) : formatNumber(counted, locale, undefined, numerals)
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
 * True when the template carries a structured block: a plural, selectordinal or select block, or a
 * number argument. The translator routes on {@link hasMessageBlock}, which is this plus the bare
 * `{x, number}` form this regex does not see (it wants the third comma).
 */
export function hasPlural(template: string): boolean {
  return /\{\s*\w+\s*,\s*(plural|selectordinal|select|number)\s*,/.test(template)
}

/**
 * True when the template carries any argument the flat `{name}` path cannot write: a plural,
 * selectordinal or select block, or a number argument in either ICU form (`{x, number}`,
 * `{x, number, 2}`).
 *
 * This is the routing predicate for the translator: a template it answers true for is rendered by
 * {@link formatMessage}, which writes its numbers through the app formatter and the reader's
 * numerals preference. `{x, number}` carries no third comma, so a caller that routed on
 * `hasPlural` alone fell through to the flat path, whose `{name}` regex does not match it, and the
 * reader saw the placeholder text itself - the failure a settings panel hit when its message was
 * rewritten from `{usedUnit}` to `{used, number}` so the catalog could hold a quantity without a
 * literal digit.
 */
export function hasMessageBlock(template: string): boolean {
  return hasPlural(template) || /\{\s*\w+\s*,\s*number\s*(?:,\s*\d)?\}/.test(template)
}
