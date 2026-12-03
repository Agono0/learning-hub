/**
 * Notation in plain-text fields (spec 02, BLK-246 and the review surface).
 *
 * A note's markdown goes through remark-math, so `$x^2$` in a page renders. A card's front, back,
 * cloze text and options are plain strings stored per format — nothing parses them — so the same
 * `$x^2$` reached the learner as five literal characters. This module is the one tokenizer the card
 * surfaces share: the web face renders what it returns, the Anki export rewrites it to the delimiters
 * Anki's MathJax understands, and speech drops the delimiters so a read-aloud card says "x squared"
 * rather than "dollar x caret two dollar".
 *
 * The rules are remark-math's, so a formula that renders in a note renders the same way on a card:
 * an inline `$` opens only when a non-space follows it, closes only on a `$` that has a non-space
 * before it, and never spans a line break. Two guards go past remark-math because a card face is
 * short and a wrong guess is loud: a `$` that follows a digit and a closing `$` that precedes one are
 * money, not maths (`$5 and $10` stays as written), and `\$` is a literal dollar sign.
 *
 * Pure: strings in, strings out. No dependency, so both the browser and the export handler use it.
 */
export type MathSegment =
  | { kind: 'text'; value: string }
  | { kind: 'inline'; value: string }
  | { kind: 'display'; value: string }

const isSpace = (ch: string): boolean => ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r'

const isDigit = (ch: string | undefined): boolean => ch !== undefined && ch >= '0' && ch <= '9'

/** A display formula must hold something and stay inside one paragraph. */
const isDisplayTex = (tex: string): boolean => tex.trim().length > 0 && !tex.includes('\n\n')

/** Inline maths is one line: a formula that wraps is almost always an unclosed `$`. */
const isInlineTex = (tex: string): boolean => tex.trim().length > 0 && !tex.includes('\n')

/**
 * The index of the `$` that closes an inline formula opened just before `from`, or -1.
 *
 * remark-math closes on any `$`; the digit guard here is what keeps "$5 and $10" out of the maths
 * path, because the `$` before `10` is followed by a digit and cannot be a closing delimiter.
 */
function findInlineClose(text: string, from: number): number {
  for (let i = from; i < text.length; i++) {
    if (text[i] !== '$') continue
    const before = text[i - 1]
    if (before === undefined || isSpace(before)) continue
    if (isDigit(text[i + 1])) continue
    return i
  }
  return -1
}

/**
 * Split plain text into literal text and formula segments.
 *
 * Adjacent literal text is merged, so `a $x$ b` yields three segments and a string with no maths
 * yields exactly one, which is the cheap check a caller uses to skip KaTeX entirely.
 */
export function splitMath(text: string): MathSegment[] {
  const out: MathSegment[] = []
  let buffer = ''
  const flush = () => {
    if (buffer.length > 0) {
      out.push({ kind: 'text', value: buffer })
      buffer = ''
    }
  }

  let i = 0
  while (i < text.length) {
    const pair = text.slice(i, i + 2)
    const ch = text[i]!

    // `\$` is a dollar sign, not a delimiter: the escape is consumed here so no caller has to
    // know about it (the Anki export then writes a plain `$`).
    if (ch === '\\' && text[i + 1] === '$') {
      buffer += '$'
      i += 2
      continue
    }

    if (pair === '$$' || pair === '\\[') {
      const close = pair === '$$' ? '$$' : '\\]'
      const end = text.indexOf(close, i + 2)
      const tex = end === -1 ? '' : text.slice(i + 2, end)
      if (end !== -1 && isDisplayTex(tex)) {
        flush()
        out.push({ kind: 'display', value: tex })
        i = end + close.length
        continue
      }
      buffer += pair
      i += 2
      continue
    }

    if (pair === '\\(') {
      const end = text.indexOf('\\)', i + 2)
      const tex = end === -1 ? '' : text.slice(i + 2, end)
      if (end !== -1 && isInlineTex(tex)) {
        flush()
        out.push({ kind: 'inline', value: tex })
        i = end + 2
        continue
      }
      buffer += pair
      i += 2
      continue
    }

    if (ch === '$') {
      const next = text[i + 1]
      const before = text[i - 1]
      if (next !== undefined && !isSpace(next) && !isDigit(before)) {
        const end = findInlineClose(text, i + 1)
        if (end !== -1) {
          const tex = text.slice(i + 1, end)
          if (isInlineTex(tex)) {
            flush()
            out.push({ kind: 'inline', value: tex })
            i = end + 1
            continue
          }
        }
      }
      buffer += '$'
      i += 1
      continue
    }

    buffer += ch
    i += 1
  }

  flush()
  return out
}

/** True when the string holds at least one formula, the check that keeps KaTeX off most cards. */
export function hasMath(text: string): boolean {
  return splitMath(text).some((segment) => segment.kind !== 'text')
}

/**
 * The same text with its formulas rewritten to the delimiters Anki's MathJax reads: `\(inline\)`
 * and `\[display\]`. Anki does not treat `$` as a math delimiter, so a card exported today arrives
 * as literal `$x^2$` on the other side; `\(x^2\)` arrives typeset.
 */
export function toAnkiMath(text: string): string {
  return splitMath(text)
    .map((segment) =>
      segment.kind === 'inline'
        ? `\\(${segment.value}\\)`
        : segment.kind === 'display'
          ? `\\[${segment.value}\\]`
          : segment.value,
    )
    .join('')
}

/**
 * The text as a person would say it: the formula's own source without its delimiters, so read-aloud
 * gets `x^2` and not `dollar x caret two dollar`.
 */
export function plainMathText(text: string): string {
  return splitMath(text)
    .map((segment) => segment.value)
    .join('')
}
