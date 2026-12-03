/**
 * TXM-005: a term becomes a review card, front the term and back the
 * definition. A term with no definition makes a card that teaches nothing, so
 * it is refused here rather than shown empty in review.
 */
import type { Term } from './types'

export interface TermCard {
  termId: string
  front: string
  back: string
  tags: string[]
}

export function termToCard(term: Term): TermCard | null {
  const front = term.term.trim()
  const back = term.definition.trim()
  if (!front || !back) return null
  return { termId: term.id, front, back, tags: [...term.tags] }
}

export function cardsFromTerms(terms: Term[]): { cards: TermCard[]; skipped: string[] } {
  const cards: TermCard[] = []
  const skipped: string[] = []
  for (const t of terms) {
    const card = termToCard(t)
    if (card) cards.push(card)
    else skipped.push(t.id)
  }
  return { cards, skipped }
}
