/**
 * Text inside a lesson block (spec 20.11 LMS-121).
 *
 * A paragraph or a heading supports bold, italic and inline code and nothing
 * else, and the renderer escapes everything else. Headings have three levels; a
 * lesson cannot start at level three, and a skipped level is fixed at render
 * rather than failing the save. A list is ordered or unordered and its
 * numbering is generated, never typed into the text. A list item cannot hold
 * another list in this version, and the editor says so instead of flattening it
 * silently. A block over five thousand characters is refused with the limit
 * named. Pasting from another source keeps the words and drops formatting this
 * lesson does not support.
 *
 * Pure: the caller stores the text.
 */

export const TEXT_MAX = 5000
export const MARKS = ['bold', 'italic', 'code'] as const
export type Mark = (typeof MARKS)[number]

export interface Span {
  text: string
  marks?: Mark[]
}

export type TextRefusal = 'too-long' | 'empty' | 'nested-list' | 'unknown-mark'

export function checkText(text: string): TextRefusal | null {
  if (text.trim() === '') return 'empty'
  if (text.length > TEXT_MAX) return 'too-long'
  return null
}

/** The refusal names the limit, so the author knows what to cut. */
export function lengthMessage(text: string): string {
  return `${text.length} of ${TEXT_MAX} characters`
}

/** A heading is level one to three, and the first heading of a lesson is never level three. */
export function headingLevel(requested: 1 | 2 | 3, isFirst: boolean): 1 | 2 | 3 {
  if (isFirst && requested === 3) return 1
  return requested
}

/** A skipped level is fixed at render, so the outline stays readable. */
export function normaliseOutline(levels: readonly (1 | 2 | 3)[]): (1 | 2 | 3)[] {
  let previous: 1 | 2 | 3 = 1
  return levels.map((level, index) => {
    const ceiling: 1 | 2 | 3 = previous === 1 ? 2 : 3
    const fixed: 1 | 2 | 3 =
      index === 0 ? (level === 3 ? 1 : level) : level > ceiling ? ceiling : level
    previous = fixed
    return fixed
  })
}

/** A list item cannot contain another list in this version, and that is said plainly. */
export function checkListItem(item: string): TextRefusal | null {
  if (/^[\s]*([-*+]|\d+[.)])\s/.test(item)) return 'nested-list'
  if (item.trim() === '') return 'empty'
  return null
}

export const NESTED_LIST_LINE: Record<'en' | 'ar', string> = {
  en: 'A list inside a list is not supported yet. Keep the item as one line of text.',
  ar: 'القوائم المتداخلة غير مدعومة بعد. اجعل العنصر سطرًا واحدًا من النص.',
}

/** Numbering is generated at render and never typed into the item. */
export function listMarker(ordered: boolean, index: number): string {
  return ordered ? `${index + 1}.` : '•'
}

/** Pasting keeps the words and drops marks this lesson does not support. */
export function pasteSpans(spans: readonly Span[]): Span[] {
  return spans.map((span) => {
    const marks = (span.marks ?? []).filter((m): m is Mark =>
      (MARKS as readonly string[]).includes(m),
    )
    return marks.length > 0 ? { text: span.text, marks } : { text: span.text }
  })
}

export const PASTE_LINE: Record<'en' | 'ar', string> = {
  en: 'Formatting this lesson does not support is dropped when you paste.',
  ar: 'يُحذف التنسيق غير المدعوم في هذا الدرس عند اللصق.',
}
