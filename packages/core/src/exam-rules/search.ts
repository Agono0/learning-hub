/**
 * Learning HUB: searching the Arabic question bank (ARE-067).
 *
 * A teacher types the word they remember, not the spelling the content uses, so
 * a query is folded before it is matched: hamza forms, alef maqsura, taa
 * marbuta, tatweel and diacritics all fold. The fold is `i18n/arabic-text`'s
 * ARB-001 normalizer with ta marbuta folded as well, because in a search box
 * "مدرسه" has to find "مدرسة"; the strict comparison used for grading does not
 * fold it. Nothing here changes stored text: the original is kept and only the
 * key is matched.
 */
import { normalizeArabic } from '../i18n/arabic-text'

/** The search fold: ARB-001, with taa marbuta folded too. */
const SEARCH_FOLD = { foldTaMarbuta: true } as const

/** The folded form of a query, for matching only. */
export function foldArabicQuery(text: string): string {
  return normalizeArabic(text, SEARCH_FOLD)
}

export interface ArabicSearchResult {
  /** Question ids whose text contains the folded query, in the order given. */
  hits: string[]
  /** The folded query, so the surface can show what was searched for. */
  foldedQuery: string
}

/**
 * Questions matching a query (ARE-067 rule 2). An empty query matches nothing
 * rather than everything: a search box that returns the whole bank on a stray
 * space is not a search.
 */
export function searchArabicQuestions(
  questions: readonly { id: string; text: string }[],
  query: string,
): ArabicSearchResult {
  const foldedQuery = foldArabicQuery(query)
  if (foldedQuery === '') return { hits: [], foldedQuery }
  return {
    hits: questions
      .filter((question) => foldArabicQuery(question.text).includes(foldedQuery))
      .map((question) => question.id),
    foldedQuery,
  }
}
