/**
 * Ink pages and recognized text in search (spec 18/17 LSR-005).
 *
 * A page of handwriting becomes searchable only after recognition, and only when the reader asked for it: running
 * recognition over every stroke someone ever made is a different product, and not one to switch on by accident. A
 * result says it came from handwriting and carries its confidence band, because recognized text is a guess and a
 * reader needs to know that before trusting a hit. The count line names how many pages are not recognized rather
 * than leaving them out of the total, so "12 results" never quietly means "12 of 40 pages". A re-run replaces the
 * page's text, and deleting the page deletes its text with it.
 */

export type ConfidenceBand = 'high' | 'medium' | 'low'

export const CONFIDENCE_HIGH = 0.9
export const CONFIDENCE_MEDIUM = 0.7

export function confidenceBand(confidence: number): ConfidenceBand {
  if (!Number.isFinite(confidence)) return 'low'
  if (confidence >= CONFIDENCE_HIGH) return 'high'
  if (confidence >= CONFIDENCE_MEDIUM) return 'medium'
  return 'low'
}

export interface RecognizedPage {
  pageId: string
  notebookId: string
  text: string
  confidence: number
  modelVersion: string
  recognizedAt: string
}

export interface InkIndex {
  /** Recognized pages, one row per page; a re-run replaces the row. */
  pages: RecognizedPage[]
  /** Pages that exist but have no recognized text, so the count line can name them. */
  unrecognizedPageIds: string[]
}

export function emptyInkIndex(): InkIndex {
  return { pages: [], unrecognizedPageIds: [] }
}

export interface RecognizeRequest {
  pageId: string
  notebookId: string
  text: string
  confidence: number
  modelVersion: string
  recognizedAt: string
  /** Recognition is opt in per page or per notebook; nothing runs without this. */
  optedIn: boolean
}

export type RecognizeOutcome =
  | { ok: true; index: InkIndex; replaced: boolean }
  | { ok: false; reason: 'not-opted-in' | 'empty-text' }

export function applyRecognition(index: InkIndex, request: RecognizeRequest): RecognizeOutcome {
  if (!request.optedIn) return { ok: false, reason: 'not-opted-in' }
  if (request.text.trim() === '') return { ok: false, reason: 'empty-text' }
  const existing = index.pages.find((page) => page.pageId === request.pageId)
  const page: RecognizedPage = {
    pageId: request.pageId,
    notebookId: request.notebookId,
    text: request.text,
    confidence: request.confidence,
    modelVersion: request.modelVersion,
    recognizedAt: request.recognizedAt,
  }
  return {
    ok: true,
    replaced: existing !== undefined,
    index: {
      pages: [...index.pages.filter((p) => p.pageId !== request.pageId), page],
      unrecognizedPageIds: index.unrecognizedPageIds.filter((id) => id !== request.pageId),
    },
  }
}

/** Deleting a page deletes its recognized text in the same operation. */
export function onPageDeleted(index: InkIndex, pageId: string): InkIndex {
  return {
    pages: index.pages.filter((page) => page.pageId !== pageId),
    unrecognizedPageIds: index.unrecognizedPageIds.filter((id) => id !== pageId),
  }
}

/** How many of the reader's pages have no recognized text. */
export function unrecognizedCount(pages: readonly { pageId: string }[], index: InkIndex): number {
  const recognized = new Set(index.pages.map((page) => page.pageId))
  return pages.filter((page) => !recognized.has(page.pageId)).length
}

/** The count line under ink results, which never hides the pages that were not searched. */
export function countLineKey(count: number): string {
  return count === 0 ? 'l6.search.ink.allRecognized' : 'l6.search.ink.unrecognized'
}

/** A result from handwriting says so, and carries the band rather than a false certainty. */
export function inkResultMark(page: RecognizedPage): { label: string; band: ConfidenceBand } {
  return { label: 'l6.search.ink.handwriting', band: confidenceBand(page.confidence) }
}

/** A jump to a recognized result highlights the recognized region, not the strokes. */
export function jumpTarget(page: RecognizedPage): { pageId: string; highlight: 'region' } {
  return { pageId: page.pageId, highlight: 'region' }
}
