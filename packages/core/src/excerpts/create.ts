/**
 * Create a quote from a selection (spec 18.44 QTA-001).
 *
 * The spec places this area at `src/quotes/`, which is the file `src/quotes.ts` already occupies: that module
 * is the motivational daily quote, an unrelated notion with the same name. A directory beside a file of the
 * same name makes `../src/quotes` resolve to the file and `../src/quotes/create` to the directory, so the
 * reading excerpt lives under `src/excerpts/` instead. Nothing in quotes.ts changes.
 */

import { createAnchor, type TextAnchor } from '../anchors'

/** Rule 5: a quote longer than this is not a quote any more. */
export const EXCERPT_MAX_CHARS = 2000

export interface Excerpt {
  id: string
  docId: string
  /** Rule 2: the exact selected text, kept as it was, never trimmed for display. */
  text: string
  /** Rule 2: the anchor that survives reflow. */
  anchor: TextAnchor
  /** Page label as the document shows it, such as a printed page number. */
  pageLabel: string | null
  createdAt: number
}

export type CreateResult =
  | { kind: 'ok'; excerpt: Excerpt }
  | { kind: 'empty' }
  | { kind: 'tooLong'; chars: number; max: number }
  | { kind: 'badRange' }

/**
 * Rules 1 to 5. An out of range selection and an empty one are told apart, because the selection toolbar
 * must not offer to quote nothing.
 */
export function createExcerpt(input: {
  id: string
  docId: string
  doc: string
  start: number
  end: number
  pageLabel?: string | null
  createdAt: number
}): CreateResult {
  if (
    !Number.isInteger(input.start) ||
    !Number.isInteger(input.end) ||
    input.start < 0 ||
    input.end > input.doc.length ||
    input.end <= input.start
  ) {
    return { kind: 'badRange' }
  }
  const anchor = createAnchor(input.doc, input.start, input.end)
  if (!anchor) return { kind: 'empty' }
  const chars = anchor.quote.length
  if (chars > EXCERPT_MAX_CHARS) return { kind: 'tooLong', chars, max: EXCERPT_MAX_CHARS }
  return {
    kind: 'ok',
    excerpt: {
      id: input.id,
      docId: input.docId,
      text: anchor.quote,
      anchor,
      pageLabel: input.pageLabel ?? null,
      createdAt: input.createdAt,
    },
  }
}

/** Rule 4: the link that opens the spot. Built from the anchor, not from a stored offset that drifts. */
export function excerptLink(excerpt: Excerpt): string {
  return `learning-hub://doc/${encodeURIComponent(excerpt.docId)}?anchor=${excerpt.anchor.start}`
}
