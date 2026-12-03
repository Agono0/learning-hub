/**
 * Searching highlights and their review state (spec 18/17 LSR-004).
 *
 * A highlight is searchable by its own text and filterable by the triage state the reader gave it. Discarded
 * highlights stay searchable - someone may be looking for the thing they threw away - but they are out of the
 * default result set, because the default answer to "find my highlights" is the ones still kept. A highlight whose
 * source text changed and could not be re-anchored is listed with a mark rather than dropped or silently shown at
 * the wrong place. Ink strokes and images are never highlight results: they have no text to match.
 */
import type { HighlightTriageState } from '../reading'

export type HighlightStateFilter = 'all' | 'new' | 'kept' | 'discarded'

export interface SearchableHighlight {
  id: string
  documentId: string
  documentTitle: string
  text: string
  triaged: HighlightTriageState
  /** Set when the highlight has a review prompt, so the result can link to it. */
  promptId?: string | null
  /** True when the source text changed and the anchor could not be rebuilt. */
  needsReanchor?: boolean
  /** True when the row is a stroke or image rather than text. */
  nonText?: boolean
}

export interface HighlightResult {
  id: string
  documentId: string
  documentTitle: string
  text: string
  stateKey: string
  promptId: string | null
  needsReanchor: boolean
}

export function stateKeyOf(state: HighlightTriageState): string {
  switch (state) {
    case 0:
      return 'l6.search.triage.new'
    case 1:
      return 'l6.search.triage.kept'
    case 2:
      return 'l6.search.triage.discarded'
  }
}

/** The filter bar's states, in order. `all` means everything the reader did not discard. */
export const HIGHLIGHT_STATE_FILTERS: readonly HighlightStateFilter[] = [
  'all',
  'new',
  'kept',
  'discarded',
]

export function includedByFilter(
  highlight: SearchableHighlight,
  filter: HighlightStateFilter,
): boolean {
  if (highlight.nonText === true) return false
  if (highlight.text.trim() === '') return false
  if (filter === 'all') return highlight.triaged !== 2
  if (filter === 'new') return highlight.triaged === 0
  if (filter === 'kept') return highlight.triaged === 1
  return highlight.triaged === 2
}

/** Only kept, anchored highlights feed review, whatever the search shows. */
export function feedsReview(highlight: SearchableHighlight): boolean {
  return highlight.triaged === 1 && highlight.needsReanchor !== true
}

export function highlightResults(
  highlights: readonly SearchableHighlight[],
  filter: HighlightStateFilter = 'all',
): HighlightResult[] {
  return highlights
    .filter((h) => includedByFilter(h, filter))
    .map((h) => ({
      id: h.id,
      documentId: h.documentId,
      documentTitle: h.documentTitle,
      text: h.text,
      stateKey: stateKeyOf(h.triaged),
      promptId: h.promptId ?? null,
      needsReanchor: h.needsReanchor === true,
    }))
}
