/**
 * Search across the glossary and the vocabulary (spec 18.39 LKP-006). One field, local, folded.
 */

import { findArabic, normalizeArabic } from '../i18n/arabic-text'

export interface SearchTerm {
  id: string
  word: string
  definition: string
  /** Rule 3: the document the word came from, so a hit can open its context. */
  docId: string
}

export interface TermHit {
  id: string
  field: 'word' | 'definition'
  match: { start: number; end: number } | null
}

/** Rule 4: the counts the search view shows above the list. */
export interface TermSearch {
  hits: TermHit[]
  counts: { words: number; definitions: number }
}

/**
 * Rules 1, 2 and 5: folded matching over both fields, an optional document filter, and no query leaving the
 * device because this is a pure function over what the caller already holds.
 */
export function searchTerms(
  terms: readonly SearchTerm[],
  query: string,
  options: { docId?: string } = {},
): TermSearch {
  const needle = normalizeArabic(query.trim())
  const scoped = options.docId ? terms.filter((t) => t.docId === options.docId) : terms
  if (needle === '') return { hits: [], counts: { words: 0, definitions: 0 } }
  const hits: TermHit[] = []
  let words = 0
  let definitions = 0
  for (const term of scoped) {
    const inWord = findArabic(term.word, query)
    if (inWord) {
      words += 1
      hits.push({ id: term.id, field: 'word', match: inWord })
      continue
    }
    if (normalizeArabic(term.definition).includes(needle)) {
      definitions += 1
      hits.push({ id: term.id, field: 'definition', match: null })
    }
  }
  return { hits, counts: { words, definitions } }
}
