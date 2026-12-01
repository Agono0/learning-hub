/**
 * The smallest single edit that turns one text into another, in code points, and where a caret goes
 * when a text changes under it. Used by an editor that holds plain text in a field and sends ops.
 */
export interface TextChange {
  /** Code point offset where the old text and the new text first differ. */
  index: number
  /** How many code points of the old text are replaced. */
  remove: number
  /** The code points that take their place. */
  insert: string
}

export function diffText(before: string, after: string): TextChange | null {
  if (before === after) return null
  const a = Array.from(before)
  const b = Array.from(after)
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA -= 1
    endB -= 1
  }
  return { index: start, remove: endA - start, insert: b.slice(start, endB).join('') }
}

/**
 * Where a caret at `offset` (code points) lands after `change`. A caret before the change stays, a
 * caret after it shifts by the length difference, a caret inside the replaced part moves to the end
 * of the inserted text.
 */
export function mapOffset(offset: number, change: TextChange): number {
  const inserted = Array.from(change.insert).length
  if (offset <= change.index) return offset
  if (offset >= change.index + change.remove) return offset - change.remove + inserted
  return change.index + inserted
}

/** UTF-16 offset of a code point offset in `text`, for fields that count in UTF-16 units. */
export function utf16Offset(text: string, codePoints: number): number {
  return Array.from(text).slice(0, codePoints).join('').length
}

/** Code point offset of a UTF-16 offset in `text`. */
export function codePointOffset(text: string, utf16: number): number {
  return Array.from(text.slice(0, utf16)).length
}
