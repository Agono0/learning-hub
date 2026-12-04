/**
 * Handwriting as one more search source, kept in a single adapter file on purpose.
 *
 * The search surface itself belongs to another lane (S6-B owns `packages/core/src/search/*` and the
 * search screen), so nothing here reaches into it. This file is the seam: it turns a page's text
 * into an index row through `core/search/ink.ts` as that module stands today, answers a query
 * through `core/penhints/search.ts`, and hands the result back in the shape a search source has.
 *
 * What the orchestra must reconcile when S6-B lands:
 *   1. Register `inkSourceProvider` in S6-B's source list, so the one search surface asks this
 *      adapter for ink hits beside documents and highlights.
 *   2. Keep recognition opt-in per page: a page without `optedIn` must never be indexed, which is
 *      what `indexInkPage` already enforces through `applyRecognition`.
 *   3. Render a hit with its kind and confidence band (`inkResultMark`), and use
 *      `countLineKey`/`unrecognized` so the count line names the pages that were not searched
 *      instead of quietly leaving them out.
 */
import {
  applyRecognition,
  countLineKey,
  inkResultMark,
  unrecognizedCount,
  type ConfidenceBand,
  type InkIndex,
} from '@learning-hub/core/search/ink'
import { searchHandwriting, type HandwrittenNote } from '@learning-hub/core/penhints/search'

/** The source kind this adapter contributes. */
export const INK_SOURCE_KIND = 'ink' as const

/** One page's text, as this device holds it. */
export interface InkPageText {
  pageId: string
  notebookId: string
  /** Text a recogniser produced on this device, when one ran. */
  recognisedText?: string
  /** What the reader typed over it. It wins over the recognised text. */
  manualText?: string
  /** 0..1 confidence of the recognised text. A manual overlay is certain, so it is 1. */
  confidence?: number
  /** Recognition is opt in: a page that was never opted in is not indexed. */
  optedIn: boolean
  modelVersion?: string
  /** Epoch milliseconds the text was last written. */
  at: number
}

export interface InkSourceHit {
  kind: typeof INK_SOURCE_KIND
  pageId: string
  matchedIn: 'manual' | 'ocr'
  confidence: number
  band: ConfidenceBand
  /** The label a result wears, saying it came from handwriting. */
  labelKey: string
}

export interface InkSourceAnswer {
  kind: typeof INK_SOURCE_KIND
  hits: InkSourceHit[]
  /** The count line under the results, which names the pages that were not searched. */
  countLineKey: string
  /** How many pages have no recognized text at all. */
  unrecognized: number
}

/** The page as the handwriting rules see it: a recognized text, a confidence, and a manual overlay. */
export function noteFor(page: InkPageText): HandwrittenNote {
  return {
    id: page.pageId,
    ocrText: page.recognisedText ?? '',
    confidence:
      page.manualText !== undefined && page.manualText !== '' ? 1 : (page.confidence ?? 0),
    ...(page.manualText !== undefined ? { manualText: page.manualText } : {}),
  }
}

/**
 * Adds or replaces one page in the ink index. A page that was not opted in is refused, and a page
 * with no text at all is refused too, so the index never claims a page is searchable when it is not.
 */
export function indexInkPage(index: InkIndex, page: InkPageText): InkIndex {
  const text = (page.manualText ?? page.recognisedText ?? '').trim()
  const outcome = applyRecognition(index, {
    pageId: page.pageId,
    notebookId: page.notebookId,
    text,
    confidence: page.manualText ? 1 : (page.confidence ?? 0),
    modelVersion: page.manualText ? 'manual-overlay' : (page.modelVersion ?? 'unknown'),
    recognizedAt: new Date(page.at).toISOString(),
    optedIn: page.optedIn,
  })
  return outcome.ok ? outcome.index : index
}

/**
 * Answers one query over the pages this device holds. `pages` is every page that exists, so the
 * count line can name the ones that are not searchable yet.
 */
export function searchInk(
  index: InkIndex,
  pages: readonly InkPageText[],
  query: string,
  minConfidence?: number,
): InkSourceAnswer {
  const notes = pages.filter((page) => page.optedIn).map(noteFor)
  const hits = searchHandwriting(notes, query, minConfidence).map((hit) => {
    const page = index.pages.find((row) => row.pageId === hit.noteId)
    const band: ConfidenceBand = page
      ? inkResultMark(page).band
      : inkResultMark({
          pageId: hit.noteId,
          notebookId: '',
          text: '',
          confidence: hit.confidence,
          modelVersion: '',
          recognizedAt: '',
        }).band
    return {
      kind: INK_SOURCE_KIND,
      pageId: hit.noteId,
      matchedIn: hit.matchedIn,
      confidence: hit.confidence,
      band,
      labelKey: 'l6.ink.handwriting.hit.' + (hit.matchedIn === 'manual' ? 'manual' : 'ocr'),
    }
  })
  return {
    kind: INK_SOURCE_KIND,
    hits,
    countLineKey: countLineKey(hits.length),
    unrecognized: unrecognizedCount(pages, index),
  }
}

/** The shape a search source registry calls. */
export const inkSourceProvider = {
  kind: INK_SOURCE_KIND,
  search: (
    index: InkIndex,
    pages: readonly InkPageText[],
    query: string,
    minConfidence?: number,
  ): InkSourceAnswer => searchInk(index, pages, query, minConfidence),
}
