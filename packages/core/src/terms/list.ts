/** TXM-001: the per document term list. */
import { makeTerm, termKey, type Term, type TermInput } from './types'

export interface AddResult {
  terms: Term[]
  term: Term
  added: boolean
}

/**
 * Adds a term, or returns the one already there for the same document and the
 * same folded spelling. A second add never overwrites a definition the reader
 * wrote: that is an edit, and an edit says so.
 */
export function addTerm(terms: Term[], input: TermInput, now: string): AddResult {
  const candidate = makeTerm(input, now)
  const existing = terms.find((t) => t.id === candidate.id)
  if (existing) return { terms, term: existing, added: false }
  const next = [...terms, candidate]
  return { terms: next, term: candidate, added: true }
}

export function editTerm(
  terms: Term[],
  id: string,
  patch: Partial<Pick<Term, 'term' | 'definition' | 'tags' | 'courseId' | 'anchor'>>,
  now: string,
): Term[] {
  return terms.map((t) =>
    t.id === id
      ? {
          ...t,
          ...patch,
          term: patch.term !== undefined ? patch.term.trim() : t.term,
          definition: patch.definition !== undefined ? patch.definition.trim() : t.definition,
          tags: patch.tags ? [...new Set(patch.tags.map((x) => x.trim()).filter(Boolean))] : t.tags,
          updatedAt: now,
        }
      : t,
  )
}

/** Deleting a term also drops the links that pointed at it, so no link dangles. */
export function deleteTerm(terms: Term[], id: string): Term[] {
  return terms
    .filter((t) => t.id !== id)
    .map((t) => (t.links.includes(id) ? { ...t, links: t.links.filter((l) => l !== id) } : t))
}

export function termsForDocument(terms: Term[], documentId: string): Term[] {
  return terms.filter((t) => t.documentId === documentId)
}

export function termsForCourse(terms: Term[], courseId: string): Term[] {
  return terms.filter((t) => t.courseId === courseId)
}

/** Sorted by spelling, with the folded key so Arabic sorts beside its own variants. */
export function sortedTerms(terms: Term[]): Term[] {
  return [...terms].sort((a, b) => termKey(a.term).localeCompare(termKey(b.term)))
}
