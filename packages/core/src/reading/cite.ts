/**
 * Cite a passage (spec 18/24 CIT-001).
 *
 * A citation is built from the document's own metadata and nothing else: a field that is missing is left out rather
 * than filled from a guess, because an invented author or year is worse than a short citation. The two styled
 * formats are labeled "like" in the menu and in this module, since they are shaped like APA and MLA without claiming
 * to be exact. A passage is capped by a setting so a citation cannot become a copy of the whole page, and the page
 * label comes from the caller, which owns the document's numbering.
 */

export type CiteFormat = 'plain' | 'apa' | 'mla'

export const CITATION_FORMATS: readonly CiteFormat[] = ['plain', 'apa', 'mla']

/** The default cap on a cited passage, in characters. */
export const PASSAGE_MAX_CHARS = 400

export interface CiteMetadata {
  title: string | null
  author: string | null
  year: string | null
}

export interface CiteOptions {
  format: CiteFormat
  /** The page the passage is on, already labeled by the caller (PGM-008). */
  pageLabel: string | null
  /** Cap on the passage, from the reader's setting. */
  limit?: number
}

function clean(value: string | null): string | null {
  if (value === null) return null
  const trimmed = value.replace(/\s+/g, ' ').trim()
  return trimmed === '' ? null : trimmed
}

/** A passage over the cap is refused, not silently cut: the reader decides what to copy. */
export function passageWithinLimit(
  text: string,
  limit = PASSAGE_MAX_CHARS,
): { ok: true; text: string } | { ok: false; reason: 'too-long'; length: number } {
  const passage = text.replace(/\s+/g, ' ').trim()
  if (passage.length > limit) return { ok: false, reason: 'too-long', length: passage.length }
  return { ok: true, text: passage }
}

/** The citation, with every missing field simply absent. */
export function formatCitation(meta: CiteMetadata, opts: CiteOptions): string {
  const title = clean(meta.title)
  const author = clean(meta.author)
  const year = clean(meta.year)
  const page = clean(opts.pageLabel)
  const parts: string[] = []
  switch (opts.format) {
    case 'apa':
      if (author !== null) parts.push(year === null ? author : `${author} (${year})`)
      else if (year !== null) parts.push(`(${year})`)
      if (title !== null) parts.push(title)
      break
    case 'mla':
      if (author !== null) parts.push(author)
      if (title !== null) parts.push(title)
      if (year !== null) parts.push(year)
      break
    case 'plain':
      if (title !== null) parts.push(title)
      if (author !== null) parts.push(author)
      if (year !== null) parts.push(year)
      break
  }
  if (page !== null) parts.push(page)
  return parts.join('. ').replace(/\.\s*\./g, '.') + (parts.length > 0 ? '.' : '')
}

/** What goes on the clipboard: the passage, then the citation on its own line. */
export function copyPayload(passage: string, citation: string): string {
  const text = passage.trim()
  const cite = citation.trim()
  if (cite === '') return text
  return `${text}\n\n${cite}`
}

/** The format label shown in the menu, which never claims to be exact. */
export function formatLabel(format: CiteFormat): string {
  switch (format) {
    case 'plain':
      return 'l6.cite.format.plain'
    case 'apa':
      return 'l6.cite.format.apaLike'
    case 'mla':
      return 'l6.cite.format.mlaLike'
  }
}
