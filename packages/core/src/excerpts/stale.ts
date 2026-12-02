/**
 * Detect moved or changed source text (spec 18.44 QTA-006). The quote is flagged, never rewritten.
 */

import { resolveAnchor, type TextAnchor } from '../anchors'

export type StaleState = 'intact' | 'moved' | 'changed' | 'orphan'

export interface StaleCheck {
  state: StaleState
  /** Where the quote is now, when it is still there. */
  start: number | null
  /** Rule 3: a fresh anchor for the new position, offered, never applied. */
  reanchor: TextAnchor | null
  /** Rule 4: the text as it was quoted. It is never replaced by the document's current text. */
  keptText: string
  /** Rule 5: nothing here edits the document or the quote. */
  needsDecision: boolean
}

/**
 * Rule 1: compare the stored text to what the anchor resolves to now.
 *
 * A quote whose anchor still resolves but whose text differs has been edited at the source, which is
 * `changed`; a quote whose anchor resolves to the same text somewhere else has `moved`. Neither rewrites the
 * stored text, and both ask the reader.
 */
export function checkStale(
  doc: string,
  storedText: string,
  anchor: TextAnchor,
  makeAnchor: (start: number, end: number) => TextAnchor | null,
): StaleCheck {
  const found = resolveAnchor(doc, anchor)
  if (found.kind !== 'found') {
    return {
      state: 'orphan',
      start: null,
      reanchor: null,
      keptText: storedText,
      needsDecision: true,
    }
  }
  const current = doc.slice(found.start, found.end)
  const reanchor = makeAnchor(found.start, found.end)
  if (current === storedText) {
    return {
      state: found.start === anchor.start ? 'intact' : 'moved',
      start: found.start,
      reanchor,
      keptText: storedText,
      needsDecision: found.start !== anchor.start,
    }
  }
  return {
    state: 'changed',
    start: found.start,
    reanchor,
    keptText: storedText,
    needsDecision: true,
  }
}
