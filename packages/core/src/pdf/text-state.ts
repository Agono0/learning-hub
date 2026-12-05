/**
 * Whether a document has text at all (spec 18/15 TLR-001).
 *
 * The reader shows a document's stored text layer, so a scan — a file whose pages are pictures — opens
 * with nothing to select, copy or search. Saying that once, in one line, is the whole point of this
 * module: the reader asks it what kind of document it has before it tells anyone there are no matches.
 *
 * Detection samples the first three pages and a middle one, and calls the document a scan when fewer
 * than a tenth of the sampled pages carry text (TLR-001 rule 1). Sampling matters because the answer is
 * computed from pages the reader already loaded, so opening a 400 page scan costs nothing extra.
 *
 * Pure: it reads page records and returns a report. Nothing here runs recognition; the spec entries for
 * running it, storing it and exporting it are not built, and they say why.
 */

/** What a document is, for the purpose of text: all text, all pictures, or both. */
export type TextState = 'text' | 'scan' | 'mixed'

/** Below this share of sampled pages with text, a document is a scan. */
export const SCAN_TEXT_SHARE = 0.1

/** The page facts detection reads. `state` is the reader's own per page reading of the text layer. */
export interface PageTextRecord {
  page: number
  text: string
  state?: 'text' | 'image-only' | 'unreliable'
}

export interface TextStateReport {
  state: TextState
  /** The pages detection actually looked at, in page order. */
  sampled: number[]
  /** Every loaded page that carries text, so a mixed document can name both sets (TLR-001 rule 3). */
  pagesWithText: number[]
  pagesWithoutText: number[]
}

function pageHasText(page: PageTextRecord): boolean {
  if (page.state === 'image-only') return false
  return page.text.trim() !== ''
}

/**
 * The pages detection reads: the first three and a middle one. A document of four pages or fewer is
 * read whole, because there is nothing to sample.
 */
export function samplePages(pageCount: number): number[] {
  const last = Math.max(0, Math.trunc(pageCount))
  if (last === 0) return []
  if (last <= 4) return Array.from({ length: last }, (_, i) => i + 1)
  const middle = Math.ceil(last / 2)
  return [...new Set([1, 2, 3, middle])].sort((a, b) => a - b)
}

/** What kind of document this is, from the pages the reader has. */
export function documentTextState(pages: readonly PageTextRecord[]): TextStateReport {
  const inPageOrder = [...pages].sort((a, b) => a.page - b.page)
  const pagesWithText = inPageOrder.filter(pageHasText).map((page) => page.page)
  const pagesWithoutText = inPageOrder.filter((page) => !pageHasText(page)).map((page) => page.page)
  const last = inPageOrder.length > 0 ? inPageOrder[inPageOrder.length - 1]!.page : 0
  const wanted = new Set(samplePages(last))
  const sampled = inPageOrder.filter((page) => wanted.has(page.page)).map((page) => page.page)
  const sampledWithText = inPageOrder.filter((page) => wanted.has(page.page) && pageHasText(page))

  // A document with no pages loaded yet is not a scan: it is a document the reader has not opened.
  if (sampled.length === 0) {
    return { state: 'text', sampled, pagesWithText, pagesWithoutText }
  }
  if (sampledWithText.length / sampled.length < SCAN_TEXT_SHARE) {
    return { state: 'scan', sampled, pagesWithText, pagesWithoutText }
  }
  if (pagesWithoutText.length > 0) {
    return { state: 'mixed', sampled, pagesWithText, pagesWithoutText }
  }
  return { state: 'text', sampled, pagesWithText, pagesWithoutText }
}

/**
 * What an empty search result means for this document. On a scan it is not "no match": the words are
 * there, as pixels, and the document has no text yet (TLR-001 rule 5).
 */
export function searchWording(report: TextStateReport): 'no-match' | 'no-text-yet' {
  return report.state === 'scan' ? 'no-text-yet' : 'no-match'
}
