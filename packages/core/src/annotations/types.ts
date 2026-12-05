/**
 * Annotation review (bundle 8c, ANN-005, ANN-009, ANN-011).
 *
 * A pure view over the `highlights` rows joined with their source. Nothing here touches the
 * database, so the same functions serve the API, the UI and the tests. Names carry the
 * `Annotation` prefix to stay clear of the older `HighlightRow` in `reading.ts`.
 */

/** Same numbers as `HighlightTriageState` in reading.ts: 0 new, 1 kept, 2 discarded. */
export type AnnotationState = 'new' | 'kept' | 'discarded'

export interface AnnotationRecord {
  id: number
  sourceId: number
  sourceTitle: string
  sourceUrl: string | null
  /** ISO time the source was added. Used as the "source recency" in search ranking. */
  sourceAddedAt: string
  sourceLastReadAt: string | null
  text: string
  note: string | null
  /** 0 new, 1 kept, 2 discarded. */
  triaged: number
  cardId: number | null
  /** ISO time the highlight was created. */
  createdAt: string
}

export function annotationState(triaged: number): AnnotationState {
  return triaged === 1 ? 'kept' : triaged === 2 ? 'discarded' : 'new'
}
