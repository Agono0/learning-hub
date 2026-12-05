/**
 * Quote to citation line (spec 18.44 QTA-005). Plain and rich forms, page label included, missing fields named.
 */

export const CITATION_STYLES = ['plain', 'rich'] as const
export type CitationStyle = (typeof CITATION_STYLES)[number]

export interface SourceMeta {
  title?: string | null
  author?: string | null
  year?: string | null
  pageLabel?: string | null
}

export interface CitationLine {
  /** Rule 4: the plain form is the one that pastes anywhere. */
  plain: string
  /** Rule 4: the rich form marks the title, for a renderer that shows emphasis. */
  rich: string
  /** Rule 3: every field the source did not have, so the reader can fix it. */
  missing: string[]
}

/** Rule 3: a missing field is named, never filled with a guess and never silently dropped. */
const REQUIRED: (keyof SourceMeta)[] = ['title', 'author', 'year']

export function citationLine(meta: SourceMeta): CitationLine {
  const missing = REQUIRED.filter((k) => {
    const v = meta[k]
    return v === undefined || v === null || v.trim() === ''
  })
  const title = meta.title?.trim() || 'Untitled'
  const author = meta.author?.trim() || ''
  const year = meta.year?.trim() || ''
  const page = meta.pageLabel?.trim() || ''
  // Rule 5: the segments keep the order they were given in. Arabic is ordered by the renderer through
  // direction, never by swapping the parts here.
  const parts = [author, year, page].filter((p) => p !== '')
  const tail = parts.length ? `, ${parts.join(', ')}` : ''
  return { plain: `${title}${tail}`, rich: `*${title}*${tail}`, missing }
}
