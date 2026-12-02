/**
 * Extract and split rules (spec 05.50, KNW-630 and KNW-631).
 *
 * Pure planning: these functions decide what a new note is called, what text it
 * holds, and what the source is left with. They write nothing, so the route or
 * the transaction can run the whole plan and refuse before touching a note.
 */

/** Longest selection an extract may carry (KNW-630 rule 7). */
export const EXTRACT_MAX_CHARS = 20000

/** Longest title an extract takes from its first line (KNW-630 rule 2). */
export const EXTRACT_TITLE_MAX = 80

export type ExtractRefusal = 'empty-selection' | 'too-long'

export interface ExtractInput {
  /** The source note's text. */
  doc: string
  /** Start of the selection, a UTF-16 offset into `doc`. */
  start: number
  /** End of the selection, exclusive. */
  end: number
}

export interface ExtractPlan {
  ok: true
  /** The new note's title, from the selection's first line of content. */
  title: string
  /** The new note's body: the selection, unchanged. */
  body: string
}

export type ExtractResult = ExtractPlan | { ok: false; code: ExtractRefusal }

/**
 * Title of a new note cut from a selection: the first line that holds content,
 * trimmed and cut at 80 characters. A selection that starts with blank lines
 * still gets the title a person would type, rather than an empty one.
 */
export function extractTitle(selection: string): string {
  for (const line of selection.split('\n')) {
    const text = line.trim()
    if (text !== '') return Array.from(text).slice(0, EXTRACT_TITLE_MAX).join('').trimEnd()
  }
  return ''
}

/**
 * Plan an extract of `[start, end)` from `doc`. The range is clamped to the
 * document, an empty selection and a selection over the limit are refused here
 * rather than at the write, and the body is the selection with its block ids
 * intact.
 */
export function planExtract(input: ExtractInput): ExtractResult {
  const start = Math.max(0, Math.min(input.start, input.doc.length))
  const end = Math.max(start, Math.min(input.end, input.doc.length))
  const selection = input.doc.slice(start, end)
  if (selection.trim() === '') return { ok: false, code: 'empty-selection' }
  if (selection.length > EXTRACT_MAX_CHARS) return { ok: false, code: 'too-long' }
  return { ok: true, title: extractTitle(selection), body: selection }
}
