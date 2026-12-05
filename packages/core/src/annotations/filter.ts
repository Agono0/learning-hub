import { annotationState, type AnnotationRecord, type AnnotationState } from './types'

/** Filters combine with AND. An omitted field does not filter. */
export interface AnnotationFilter {
  states?: AnnotationState[]
  /** `linked` keeps highlights that point at a card, `unlinked` the rest. */
  card?: 'linked' | 'unlinked'
  /** Inclusive local-calendar day bounds, YYYY-MM-DD, compared on the created date. */
  from?: string
  to?: string
  sourceId?: number
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** Calendar day of an ISO timestamp, taken as written (no timezone shift). */
function dayOf(iso: string): string {
  return iso.slice(0, 10)
}

export function matchesAnnotationFilter(a: AnnotationRecord, f: AnnotationFilter): boolean {
  if (f.states?.length && !f.states.includes(annotationState(a.triaged))) return false
  if (f.card === 'linked' && a.cardId === null) return false
  if (f.card === 'unlinked' && a.cardId !== null) return false
  if (f.sourceId !== undefined && a.sourceId !== f.sourceId) return false
  const day = dayOf(a.createdAt)
  if (f.from && DAY.test(f.from) && day < f.from) return false
  if (f.to && DAY.test(f.to) && day > f.to) return false
  return true
}

export function filterAnnotations(
  rows: AnnotationRecord[],
  f: AnnotationFilter,
): AnnotationRecord[] {
  return rows.filter((a) => matchesAnnotationFilter(a, f))
}

export interface AnnotationCounts {
  total: number
  state: Record<AnnotationState, number>
  card: { linked: number; unlinked: number }
}

/**
 * Count per filter option. Each group is counted with every OTHER group applied and its own
 * group left open, so a chip shows what you would get by choosing it (rule 1: filters combine
 * and show a count per filter). `total` is the count under the full filter.
 */
export function countAnnotations(rows: AnnotationRecord[], f: AnnotationFilter): AnnotationCounts {
  const withoutState = filterAnnotations(rows, { ...f, states: undefined })
  const withoutCard = filterAnnotations(rows, { ...f, card: undefined })
  const state: Record<AnnotationState, number> = { new: 0, kept: 0, discarded: 0 }
  for (const a of withoutState) state[annotationState(a.triaged)] += 1
  return {
    total: filterAnnotations(rows, f).length,
    state,
    card: {
      linked: withoutCard.filter((a) => a.cardId !== null).length,
      unlinked: withoutCard.filter((a) => a.cardId === null).length,
    },
  }
}

/** Selection helpers for rule 2: select all filtered and invert, over the filtered ids only. */
export function selectAllIds(filtered: AnnotationRecord[]): Set<number> {
  return new Set(filtered.map((a) => a.id))
}

export function invertSelection(filtered: AnnotationRecord[], selected: Set<number>): Set<number> {
  return new Set(filtered.filter((a) => !selected.has(a.id)).map((a) => a.id))
}

/** Rule 4: bulk to cards is capped at 50 drafts per action. */
export const MAX_BULK_CARD_DRAFTS = 50

export interface AnnotationCardDraft {
  highlightId: number
  sourceId: number
  /** Back of the card: the quote. The learner writes the front in the draft list. */
  quote: string
  note: string | null
  sourceTitle: string
}

/**
 * Turns selected highlights into card drafts. Highlights that already have a card are skipped
 * (they would duplicate it) and counted in `skippedLinked`; anything past the cap is counted in
 * `skippedOverCap` so the UI can say what was left out.
 */
export function draftCardsFromAnnotations(rows: AnnotationRecord[]): {
  drafts: AnnotationCardDraft[]
  skippedLinked: number
  skippedOverCap: number
} {
  const open = rows.filter((a) => a.cardId === null)
  const drafts = open.slice(0, MAX_BULK_CARD_DRAFTS).map((a) => ({
    highlightId: a.id,
    sourceId: a.sourceId,
    quote: a.text,
    note: a.note,
    sourceTitle: a.sourceTitle,
  }))
  return {
    drafts,
    skippedLinked: rows.length - open.length,
    skippedOverCap: Math.max(0, open.length - MAX_BULK_CARD_DRAFTS),
  }
}
