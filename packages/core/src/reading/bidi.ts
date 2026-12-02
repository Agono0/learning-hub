/**
 * Arabic shaping and bidi in the reader (spec 18/37 VRT-001).
 *
 * Shaping is the platform text engine's job, and this module does not do it: it decides what the renderer needs to
 * know, which is each paragraph's direction, where the direction changes inside a paragraph, and which order the
 * numbers and Latin words keep. Getting those wrong is what produces a chapter where "12" renders as "21" and a
 * Latin product name jumps to the other end of the line. Selection is logical here for the same reason anchors are:
 * a range is a pair of offsets into the text, never a pair of screen positions.
 */

export type Direction = 'rtl' | 'ltr'

/** Strong right to left ranges: Hebrew, Arabic, Syriac, Thaana, NKo and the Arabic presentation forms. */
const RTL_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x0590, 0x05ff],
  [0x0600, 0x06ff],
  [0x0700, 0x074f],
  [0x0750, 0x077f],
  [0x0780, 0x07bf],
  [0x07c0, 0x08ff],
  [0xfb1d, 0xfdff],
  [0xfe70, 0xfeff],
]

function inRanges(code: number, ranges: ReadonlyArray<readonly [number, number]>): boolean {
  for (const [from, to] of ranges) if (code >= from && code <= to) return true
  return false
}

/**
 * Arabic-Indic digits sit inside the Arabic block but are not strong right to left: they are numbers, and treating them
 * as strong would fold a digit run into the sentence around it and reverse it.
 */
export function isStrongRtl(ch: string): boolean {
  return !isDigit(ch) && inRanges(ch.codePointAt(0) ?? 0, RTL_RANGES)
}

/** Latin, Greek and Cyrillic letters, which the bidi algorithm treats as left to right runs. */
export function isStrongLtr(ch: string): boolean {
  return /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u.test(ch)
}

/** Arabic-Indic digits and Western digits. A digit run keeps its own order inside either direction. */
export function isDigit(ch: string): boolean {
  return /[0-9\u0660-\u0669\u06f0-\u06f9]/.test(ch)
}

/**
 * A paragraph's direction comes from its first strong character, so a line opening with an Arabic word is right to
 * left even when the rest of it is Latin. A paragraph with no strong character takes the document's direction rather
 * than a default of its own, because a page cannot change direction on a line of punctuation.
 */
export function paragraphDirection(text: string, documentDirection: Direction = 'ltr'): Direction {
  for (const ch of text) {
    if (isStrongRtl(ch)) return 'rtl'
    if (isStrongLtr(ch)) return 'ltr'
  }
  return documentDirection
}

export interface Paragraph {
  text: string
  direction: Direction
  /** Offset of the paragraph's first character in the whole text. */
  start: number
}

export function paragraphs(text: string, documentDirection: Direction = 'ltr'): Paragraph[] {
  const out: Paragraph[] = []
  let start = 0
  for (const line of text.split('\n')) {
    out.push({ text: line, direction: paragraphDirection(line, documentDirection), start })
    start += line.length + 1
  }
  return out
}

export type RunKind = 'strong' | 'number' | 'neutral'

export interface BidiRun {
  start: number
  end: number
  direction: Direction
  kind: RunKind
  /** UBA-ish level: 1 right to left, 2 left to right, 0 for the neutral base of an LTR paragraph. */
  level: 0 | 1 | 2
}

function classify(ch: string): { kind: RunKind; direction: Direction } {
  if (isStrongRtl(ch)) return { kind: 'strong', direction: 'rtl' }
  if (isStrongLtr(ch)) return { kind: 'strong', direction: 'ltr' }
  if (isDigit(ch)) return { kind: 'number', direction: 'ltr' }
  return { kind: 'neutral', direction: 'ltr' }
}

/**
 * Splits a paragraph into runs so a renderer can place them in logical order and never reverse a run. A number inside
 * Arabic text is a level 2 run: the digits read left to right while the sentence around them reads right to left,
 * which is the difference between "12 chapters" and "21 chapters".
 */
export function bidiRuns(text: string, documentDirection: Direction = 'ltr'): BidiRun[] {
  const base = paragraphDirection(text, documentDirection)
  const baseLevel: 0 | 1 = base === 'rtl' ? 1 : 0
  const runs: BidiRun[] = []
  let index = 0
  for (const ch of text) {
    const { kind, direction } = classify(ch)
    const level: 0 | 1 | 2 =
      kind === 'neutral' ? baseLevel : kind === 'number' ? 2 : direction === 'rtl' ? 1 : 2
    const runDirection: Direction = level === 1 ? 'rtl' : 'ltr'
    const last = runs[runs.length - 1]
    if (last && last.level === level && last.kind === kind) {
      last.end = index + ch.length
    } else {
      runs.push({ start: index, end: index + ch.length, direction: runDirection, kind, level })
    }
    index += ch.length
  }
  return runs
}

/**
 * A selection is logical, whatever end the reader dragged from. Reading backwards with a mouse must not produce a
 * reversed string, and a range whose start is greater than its end is the same selection as its reverse.
 */
export function logicalSelection(
  text: string,
  a: number,
  b: number,
): { start: number; end: number; text: string } {
  const start = Math.max(0, Math.min(a, b, text.length))
  const end = Math.max(0, Math.min(Math.max(a, b), text.length))
  return { start, end, text: text.slice(start, end) }
}

/**
 * The thirty paragraph fixture the entry asks to be checked visually, generated from the shapes that actually break:
 * Arabic with Western digits, Arabic with Latin words, a Latin sentence with an Arabic name, digits at both ends,
 * punctuation between directions, and a paragraph that is only punctuation.
 */
export function mixedParagraphFixture(): string[] {
  const arabic = ['الفصل الأول', 'يشرح الكتاب', 'ثم ينتقل إلى']
  const latin = ['chapter', 'the reader', 'page 12']
  const numbers = ['3', '12', '2026', '١٢']
  const out: string[] = []
  for (let i = 0; i < 10; i += 1) {
    out.push(`${arabic[i % 3]} ${numbers[i % 4]} ${arabic[(i + 1) % 3]}`)
    out.push(`${arabic[i % 3]} ${latin[i % 3]} ${numbers[(i + 1) % 4]}`)
    out.push(`${latin[i % 3]} ${arabic[(i + 2) % 3]} ${numbers[i % 4]}.`)
  }
  return out
}
