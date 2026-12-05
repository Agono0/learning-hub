/** TXM-008: search and filters over the term list, with counts. */
import { termKey, type Term } from './types'

export interface TermFilter {
  text?: string
  courseId?: string
  documentId?: string
  tag?: string
}

export interface TermSearchResult {
  items: Term[]
  counts: {
    byCourse: Record<string, number>
    byTag: Record<string, number>
    byDocument: Record<string, number>
  }
}

function bump(map: Record<string, number>, key: string | null): void {
  if (!key) return
  map[key] = (map[key] ?? 0) + 1
}

export function searchTerms(terms: Term[], filter: TermFilter = {}): TermSearchResult {
  const needle = filter.text ? termKey(filter.text) : ''
  const items = terms.filter((t) => {
    if (filter.courseId && t.courseId !== filter.courseId) return false
    if (filter.documentId && t.documentId !== filter.documentId) return false
    if (filter.tag && !t.tags.includes(filter.tag)) return false
    if (needle) {
      const hay = `${termKey(t.term)} ${termKey(t.definition)} ${t.tags.map(termKey).join(' ')}`
      if (!hay.includes(needle)) return false
    }
    return true
  })
  const counts = {
    byCourse: {} as Record<string, number>,
    byTag: {} as Record<string, number>,
    byDocument: {} as Record<string, number>,
  }
  for (const t of items) {
    bump(counts.byCourse, t.courseId)
    bump(counts.byDocument, t.documentId)
    for (const tag of t.tags) bump(counts.byTag, tag)
  }
  return { items, counts }
}
