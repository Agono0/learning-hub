/**
 * Reader outline (spec area 48, OTL-001 to OTL-008): the contents of a document,
 * where the reader is in it, and how they move through it.
 *
 * AS-BUILT: the reader had no outline at all. The types here are shared by every
 * source: a PDF outline, an EPUB nav document, the document's own headings, or a
 * generated outline guessed from type sizes. `source` says which, because a
 * guessed outline has to be labelled as one.
 */

export type OutlineSource = 'pdf' | 'epub' | 'headings' | 'guessed'

/** OTL-001 rule 5 and OTL-008 rule 3: six levels, deeper entries clamp to six. */
export const OUTLINE_MAX_DEPTH = 6
/** A document with more entries than this is cut, and the cut is reported. */
export const OUTLINE_MAX_ENTRIES = 2000

export interface OutlineEntry {
  id: string
  title: string
  /** 1 to 6. A deeper node from the source is clamped, never dropped. */
  depth: number
  /** One based page, for a paged document. */
  page?: number
  /** The link an EPUB nav document gives, kept as it came. */
  href?: string
  /** Word offset where the section starts, when the document has text offsets. */
  wordStart?: number
  children: OutlineEntry[]
  /** OTL-004 rule 1: the title was guessed from type size, not given by the document. */
  guessed?: boolean
}

export interface Outline {
  entries: OutlineEntry[]
  source: OutlineSource
  /** True when any title in the outline was guessed (OTL-004 rule 1). */
  guessed: boolean
  /** Entries dropped because the source was malformed. */
  dropped: number
  /** Entries cut by `OUTLINE_MAX_ENTRIES`. */
  truncated: number
  /** Set when there is nothing to show, so the pane says why. */
  emptyKey?: 'outline.empty'
}

/** A node as a PDF outline or an EPUB nav document hands it over. */
export interface SourceNode {
  title: string
  page?: number
  href?: string
  children?: SourceNode[]
}

/** A heading found in the document text, for the fallback outline. */
export interface HeadingCandidate {
  text: string
  /** 1 to 6, from the Markdown level or the type size. */
  level: number
  page?: number
  wordStart?: number
}

export function countEntries(entries: OutlineEntry[]): number {
  let total = 0
  for (const entry of entries) total += 1 + countEntries(entry.children)
  return total
}

/** Depth first, parents before children: the order a pane shows and a reader walks. */
export function flattenOutline(entries: OutlineEntry[]): OutlineEntry[] {
  const out: OutlineEntry[] = []
  const walk = (list: OutlineEntry[]) => {
    for (const entry of list) {
      out.push(entry)
      walk(entry.children)
    }
  }
  walk(entries)
  return out
}
