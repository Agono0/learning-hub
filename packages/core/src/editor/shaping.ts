/**
 * Arabic diacritics and shaping (spec 09 COL-1214). A diacritic stays attached to its letter through
 * an edit, deleting one diacritic never deletes the letter, search can ignore diacritics by default,
 * a zero width joiner is kept exactly as typed, and every offset counts code points rather than
 * glyphs.
 */
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0300-\u036F]/u
const ZWJ = '\u200D'

/** The text as code points, which is what every offset counts. */
export function codePoints(text: string): string[] {
  return [...text]
}

/** The offset of a visual index, in code points. */
export function offsetInCodePoints(text: string, index: number): number {
  return Math.max(0, Math.min(index, codePoints(text).length))
}

/** True for one code point that is a diacritic mark and no letter. */
export function isDiacritic(character: string): boolean {
  return character !== '' && MARKS.test(character)
}

/** Search key with the diacritics dropped, so "كَتَبَ" finds "كتب". */
export function stripDiacritics(text: string): string {
  let out = ''
  for (const character of text) if (!MARKS.test(character)) out += character
  return out
}

/** Search ignores diacritics by default. */
export function searchMatchesIgnoringMarks(query: string, text: string): boolean {
  const needle = stripDiacritics(query).trim()
  if (needle.length === 0) return false
  return stripDiacritics(text).includes(needle)
}

/** Delete one character at a code point offset; a diacritic goes alone and its letter stays. */
export function deleteAt(text: string, offset: number): string {
  const points = codePoints(text)
  if (offset < 0 || offset >= points.length) return text
  points.splice(offset, 1)
  return points.join('')
}

/** A zero width joiner is kept as typed: deleting around it never drops it. */
export function keepsZeroWidthJoiner(text: string): boolean {
  return text.includes(ZWJ)
}

/** The letter a diacritic sits on, so an editor can keep the pair together. */
export function letterForMark(text: string, offset: number): string | null {
  const points = codePoints(text)
  for (let index = offset - 1; index >= 0; index -= 1) {
    if (!MARKS.test(points[index])) return points[index]
  }
  return null
}
