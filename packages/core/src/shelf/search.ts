/**
 * Shelf search (spec 18.66 SHL-007). Local, folded, ranked, capped.
 *
 * The base fold is the tasks search fold (tasks/search.ts, exported for this), so the shelf and task search cannot
 * drift apart on case or diacritics. On top of it the shelf adds the Arabic letter variants the spec names, for
 * matching only: the stored title is never rewritten.
 */

import { foldSearchText } from '../tasks/search'
import { isArabicMark } from '../i18n/arabic-text'

/** Rule 4: results are capped. */
export const SHELF_SEARCH_LIMIT = 50

export interface ShelfDoc {
  id: number
  title: string
  author: string | null
  tags: readonly string[]
  updatedAt: string
}

export type MatchField = 'titlePrefix' | 'titleSubstring' | 'author' | 'tag'

export interface ShelfHit {
  id: number
  rank: number
  matchField: MatchField
}

/**
 * Arabic combining marks, dropped one code point at a time.
 *
 * The shared tasks fold strips the Latin combining block (U+0300 to U+036F) only. Arabic tashkeel lives in
 * U+064B to U+065F, and NFD turns a letter like أ into ا plus a combining hamza in that same range, so without
 * this pass a vocalised title never matches its plain form and the alef map below never sees the letter it
 * looks for. The mark predicate is the platform one, so the shelf cannot disagree with the rest of the app about
 * what a mark is.
 */
function stripArabicMarks(text: string): string {
  let out = ''
  for (const ch of text) if (!isArabicMark(ch)) out += ch
  return out
}

/**
 * Rule 3: alef variants to bare alef, ta marbuta to ha, alef maqsura to ya. Matching only.
 *
 * Runs after the shared fold and the mark strip, so what is left is the letters themselves.
 */
export function foldArabicVariants(text: string): string {
  return text
    .replace(/[\u0623\u0625\u0622]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064A')
}

function fold(text: string): string {
  return foldArabicVariants(stripArabicMarks(foldSearchText(text)))
}

/**
 * Rules 1, 2 and 5: title prefix ranks above title substring, then author, then tag. Ties break by recency and
 * then id, the same shape task search uses, so two runs of the same shelf give the same order.
 *
 * Rule 6: an empty query returns nothing from search; the screen shows the plain shelf instead, which is the
 * caller's decision and not this function's.
 */
export function searchShelf(
  docs: readonly ShelfDoc[],
  rawQuery: string,
  options: { limit?: number } = {},
): ShelfHit[] {
  const query = fold(rawQuery.trim())
  if (query === '') return []
  const limit = options.limit ?? SHELF_SEARCH_LIMIT
  const hits: { hit: ShelfHit; updatedAt: string }[] = []
  for (const doc of docs) {
    const title = fold(doc.title)
    const author = fold(doc.author ?? '')
    const tags = doc.tags.map(fold)
    const at = title.indexOf(query)
    let rank = 0
    let matchField: MatchField = 'tag'
    if (at === 0) {
      rank = 100
      matchField = 'titlePrefix'
    } else if (at > 0) {
      // A later match in the title is still a title match, just a less specific one.
      rank = 80 - Math.min(20, at)
      matchField = 'titleSubstring'
    } else if (author.includes(query)) {
      rank = 60
      matchField = 'author'
    } else if (tags.some((tag) => tag.includes(query))) {
      rank = 40
      matchField = 'tag'
    } else {
      continue
    }
    hits.push({ hit: { id: doc.id, rank, matchField }, updatedAt: doc.updatedAt })
  }
  hits.sort(
    (a, b) =>
      b.hit.rank - a.hit.rank || b.updatedAt.localeCompare(a.updatedAt) || a.hit.id - b.hit.id,
  )
  return hits.slice(0, limit).map((h) => h.hit)
}

/** Rule 4 and the announcement: the count is what the screen reads out, once per settled query. */
export function searchShelfCount(hits: readonly ShelfHit[]): {
  key: string
  params: Record<string, string | number>
} {
  return { key: 'l6y.shelf.results', params: { count: hits.length } }
}
