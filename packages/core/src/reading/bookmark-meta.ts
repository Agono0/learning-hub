/**
 * Bookmark names and colors (spec 18/23 BMK-002).
 *
 * A color is never the only signal: every bookmark color carries a name, stored as text beside the color id,
 * so a person who cannot tell the five apart still reads which one it is. Names are short (60 characters),
 * renamed in place, and default to the nearest heading, which is what a reader would have called the place.
 * Search folds Arabic forms so a name typed without diacritics still finds one written with them.
 */

export const BOOKMARK_NAME_MAX = 60

export const BOOKMARK_COLORS = ['blue', 'red', 'amber', 'green', 'violet'] as const
export type BookmarkColor = (typeof BOOKMARK_COLORS)[number]

/** The name key for a color. The label travels with the color, so color is never alone. */
export function colorLabelKey(color: BookmarkColor): string {
  return `l6.bookmark.color.${color}`
}

export function isBookmarkColor(value: unknown): value is BookmarkColor {
  return typeof value === 'string' && (BOOKMARK_COLORS as readonly string[]).includes(value)
}

/** Trim, collapse runs of whitespace, cut at a word boundary, and return null when nothing is left. */
export function normalizeBookmarkName(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const flat = raw.replace(/\s+/g, ' ').trim()
  if (flat === '') return null
  if (flat.length <= BOOKMARK_NAME_MAX) return flat
  const cut = flat.slice(0, BOOKMARK_NAME_MAX)
  const space = cut.lastIndexOf(' ')
  return (space > 0 ? cut.slice(0, space) : cut).trim()
}

export interface OutlineEntry {
  title: string
  /** Where the heading starts, as a share of the document. */
  percent: number
}

/**
 * The nearest heading, used as the bookmark's default name. Ties go to the heading before the position: a
 * reader bookmarking at a section's first line means that section, not the next one.
 */
export function defaultBookmarkName(
  outline: readonly OutlineEntry[],
  percent: number,
): string | null {
  let best: OutlineEntry | null = null
  let bestDistance = Number.POSITIVE_INFINITY
  for (const entry of outline) {
    const title = normalizeBookmarkName(entry.title)
    if (title === null) continue
    const distance = Math.abs(entry.percent - percent)
    const before = entry.percent <= percent
    const bestBefore = best !== null && best.percent <= percent
    if (
      distance < bestDistance ||
      (distance === bestDistance && before && !bestBefore) ||
      (distance === bestDistance &&
        before === bestBefore &&
        best !== null &&
        entry.percent < best.percent)
    ) {
      best = { title, percent: entry.percent }
      bestDistance = distance
    }
  }
  return best === null ? null : best.title
}

/** The color last used in this document, so the next bookmark in it starts where the reader left off. */
export function rememberedColor(
  bySource: Readonly<Record<number, string>>,
  sourceId: number,
): BookmarkColor | null {
  const value = bySource[sourceId]
  return isBookmarkColor(value) ? value : null
}

export function rememberColor(
  bySource: Readonly<Record<number, string>>,
  sourceId: number,
  color: BookmarkColor,
): Record<number, string> {
  return { ...bySource, [sourceId]: color }
}

const ARABIC_DIACRITICS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g

/** Fold a string for search: case, Arabic diacritics and tatweel, and the letter forms that vary. */
export function foldForSearch(value: string): string {
  return value
    .normalize('NFKC')
    .replace(ARABIC_DIACRITICS, '')
    .replace(/[\u0622\u0623\u0625]/g, '\u0627')
    .replace(/\u0649/g, '\u064a')
    .replace(/\u0629/g, '\u0647')
    .toLowerCase()
    .trim()
}

export interface SearchableBookmark {
  name: string | null
  excerpt: string
}

/** Bookmarks whose name or excerpt contains the query. An empty query returns everything. */
export function searchBookmarks<T extends SearchableBookmark>(
  bookmarks: readonly T[],
  query: string,
): T[] {
  const needle = foldForSearch(query)
  if (needle === '') return [...bookmarks]
  return bookmarks.filter((b) => {
    const name = b.name === null ? '' : foldForSearch(b.name)
    return name.includes(needle) || foldForSearch(b.excerpt).includes(needle)
  })
}
