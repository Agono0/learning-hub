/**
 * QTA-006: a quote goes stale when the source no longer holds its text. The stored
 * text is kept and nothing is rewritten; the reader is offered a re-anchor and
 * decides.
 */
import { createAnchor, type TextAnchor } from '../anchors'
import type { Quote } from './types'

export type StaleState = 'current' | 'moved' | 'changed' | 'missing'

/**
 * `resolve` is what the anchor machinery found in the source as it is now: a
 * location and the text there, or null when the quote could not be found.
 */
export function staleState(
  quote: Quote,
  resolve: { text: string; start: number } | null,
): StaleState {
  if (!resolve) return 'missing'
  if (resolve.text === quote.text) {
    return resolve.start === quote.source.anchor?.start ? 'current' : 'moved'
  }
  return 'changed'
}

/** QTA-006 rule 3: re-anchor against the source as it is now, without touching the text. */
export function reanchor(
  quote: Quote,
  source: string,
  found: { start: number; end: number },
): QuoteResultFix {
  const anchor: TextAnchor = createAnchor(source, found.start, found.end) ?? quote.source.anchor!
  return { quote: { ...quote, source: { ...quote.source, anchor }, stale: false } }
}

type QuoteResultFix = { quote: Quote }

/** QTA-006 rule 2 and 4: the flag and the words are separate, and only the flag moves. */
export function markStale(quote: Quote, state: StaleState): Quote {
  return { ...quote, stale: state !== 'current' }
}
