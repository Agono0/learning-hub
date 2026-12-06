/**
 * The service that fills and reads a document's page text layers (spec 18/15 TLR-002 to TLR-008).
 *
 * `packages/core/src/ocr` holds the rules and `packages/db/src/repos/page-text-layers.ts` moves the rows;
 * this is the one place the app calls both. A layer reaches the store three ways:
 *
 *  - seedNativeLayers: at import, from the text the PDF already carries (what unpdf extracted). Real.
 *  - storeRecognizedLayers: text a recognizer produced, written as the next revision of its page. Real,
 *    and reached by PUT /api/reader/documents/:id/text-layers.
 *  - runRecognition: the run over the pages that have no text (TLR-002), driven through the run state
 *    machine. It takes a `PageRecognizer`; none is configured on this build, so it answers
 *    `unavailable` and writes nothing. That is the one seam: no OCR binary or model ships here.
 *
 * A page id is `<documentId>:<page>`, the same pair the ink routes already use for a PDF page.
 */
import * as pageTextLayersRepo from '@learning-hub/db/repos/page-text-layers'
import * as readingStateRepo from '@learning-hub/db/repos/reading-state'
import {
  applyChange,
  beginPage,
  citationNote,
  defaultRange,
  finishPage,
  invalidatesLayer,
  progress,
  recognitionPath,
  searchAnswer,
  searchLayers,
  startRun,
  type OcrRun,
  type PageChangeKind,
  type PageTextLayer,
  type SearchHit,
  type WordBox,
} from '@learning-hub/core/ocr/index'

export const pageIdOf = (documentId: number, page: number): string => `${documentId}:${page}`

/** What a recognizer hands back for one page. Boxes are page-space rectangles, 0..1 of the page. */
export interface RecognizedPage {
  text: string
  boxes: WordBox[]
  /** Mean word confidence, 0..1. */
  confidence: number
  rtl?: boolean
}

export type PageRecognizer = (input: {
  documentId: number
  page: number
  language: string
}) => Promise<RecognizedPage | null>

/**
 * The recognizer this build runs. There is none: recognition needs a local model that is not in this
 * tree, so the seam stays closed rather than guessing text. A device or worker build returns its
 * recognizer here.
 */
export function configuredRecognizer(): PageRecognizer | null {
  return null
}

interface SeedPage {
  page: number
  text: string
  words?: readonly { text: string; x: number; y: number; w: number; h: number }[] | null
}

function boxesOf(words: SeedPage['words']): WordBox[] {
  return (words ?? []).map((w, i) => ({
    text: w.text,
    x0: w.x,
    y0: w.y,
    x1: w.x + w.w,
    y1: w.y + w.h,
    line: 0,
    word: i,
  }))
}

/**
 * Import: store the text the file already carried as each page's native layer. A page with no text gets
 * no layer, so a scan reads as "no text yet" instead of as a page with an empty layer (TLR-001 rule 5).
 * Seeding the same text twice does not stack a revision. Returns how many layers were written.
 */
export function seedNativeLayers(
  documentId: number,
  pages: readonly SeedPage[],
  nowMs: number = Date.now(),
): number {
  let written = 0
  for (const p of pages) {
    if (p.text.trim() === '') continue
    const pageId = pageIdOf(documentId, p.page)
    const latest = pageTextLayersRepo.latestPageTextLayer(pageId)
    if (latest && latest.kind === 'native' && latest.text === p.text && latest.staleAtMs === null)
      continue
    pageTextLayersRepo.savePageTextLayer({
      pageId,
      kind: 'native',
      text: p.text,
      boxes: boxesOf(p.words),
      nowMs,
    })
    written += 1
  }
  return written
}

/** A recognized page, written as the next revision of its page; the native one stays as an older one. */
export function storeRecognizedLayers(
  documentId: number,
  pages: readonly (RecognizedPage & { page: number })[],
  opts: { modelVersion: string; nowMs?: number },
): number {
  const nowMs = opts.nowMs ?? Date.now()
  for (const p of pages) {
    pageTextLayersRepo.savePageTextLayer({
      pageId: pageIdOf(documentId, p.page),
      kind: 'recognized',
      text: p.text,
      boxes: p.boxes,
      modelVersion: opts.modelVersion,
      confidence: p.confidence,
      rtl: p.rtl === true,
      nowMs,
    })
  }
  return pages.length
}

/**
 * TLR-008: a page whose text was replaced loses its old layers' freshness. A rotate, crop or reorder
 * keeps them (the boxes are page space), which `invalidatesLayer` decides.
 */
export function noteLayerChange(
  documentId: number,
  page: number,
  change: PageChangeKind,
  nowMs: number = Date.now(),
): boolean {
  if (!invalidatesLayer(change)) return false
  const pageId = pageIdOf(documentId, page)
  const latest = pageTextLayersRepo.latestPageTextLayer(pageId)
  if (!latest) return false
  const [after] = applyChange([latest], { change, pageId, nowMs })
  if (!after || after.staleAtMs === null) return false
  pageTextLayersRepo.markPageTextLayerStale(pageId, nowMs)
  return true
}

export type RunOutcome =
  | { status: 'unavailable' }
  | { status: 'nothing-to-do' }
  | { status: 'ok'; run: OcrRun; done: number; failed: number; total: number }

/**
 * TLR-002: recognize the pages without text, one at a time, through the run state machine. A page that
 * fails is marked failed and the run carries on (rule 6). With no recognizer configured it does nothing
 * and says so.
 */
export async function runRecognition(input: {
  documentId: number
  language: string
  recognizer: PageRecognizer | null
  modelVersion?: string
  nowMs?: number
}): Promise<RunOutcome> {
  if (recognitionPath(input.recognizer !== null) === 'unavailable' || !input.recognizer)
    return { status: 'unavailable' }
  const now = input.nowMs ?? Date.now()
  const stored = readingStateRepo.listPages(input.documentId)
  const documentPages = stored.map((p) => ({
    pageId: pageIdOf(input.documentId, p.page),
    hasText: p.text.trim() !== '',
  }))
  if (defaultRange(documentPages).length === 0) return { status: 'nothing-to-do' }
  const started = startRun({
    id: `run-${input.documentId}-${now}`,
    documentId: String(input.documentId),
    language: input.language,
    documentPages,
    nowMs: now,
    modelVersion: input.modelVersion ?? null,
  })
  if (!started.ok) return { status: 'nothing-to-do' }
  let run = started.run
  for (const entry of [...run.pages]) {
    const page = Number(entry.pageId.split(':')[1])
    run = beginPage(run, entry.pageId)
    let result: RecognizedPage | null = null
    try {
      result = await input.recognizer({
        documentId: input.documentId,
        page,
        language: input.language,
      })
    } catch {
      result = null
    }
    if (result && result.text.trim() !== '') {
      storeRecognizedLayers(input.documentId, [{ page, ...result }], {
        modelVersion: input.modelVersion ?? 'unknown',
        nowMs: now,
      })
      run = finishPage(run, entry.pageId, { ok: true, confidence: result.confidence }, now)
    } else {
      run = finishPage(run, entry.pageId, { ok: false }, now)
    }
  }
  const p = progress(run)
  return { status: 'ok', run, done: p.done, failed: p.failed, total: p.total }
}

export interface SearchHitView {
  kind: PageTextLayer['kind']
  band?: SearchHit['band']
  context: string
  matchStart: number
  matchLength: number
  /** Where the match starts in the page's own text. */
  offset: number
  /** The word rectangle the match starts in, page space; null when the layer carries no boxes. */
  box: { x0: number; y0: number; x1: number; y1: number } | null
  /** The one sentence that says the text was recognized; present on a recognized hit only. */
  noteKey?: string
}

export interface DocumentSearchResult {
  status: 'ok' | 'too-short' | 'no-text-yet'
  minimum?: number
  total: number
  /** Pages whose newest layer is stale and was left out of the search (TLR-008). */
  stalePages: number[]
  groups: { page: number; count: number; hits: SearchHitView[] }[]
}

/** The box of the word that holds `offset`, found by walking the boxes' text through the layer text. */
export function boxAtOffset(layer: PageTextLayer, offset: number): SearchHitView['box'] {
  let cursor = 0
  for (const b of layer.boxes) {
    const at = layer.text.indexOf(b.text, cursor)
    if (at === -1) continue
    if (offset >= at && offset < at + b.text.length)
      return { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }
    cursor = at + b.text.length
  }
  return null
}

/**
 * TLR-004: search one document across native and recognized layers. A page stored before layers existed
 * is given its native layer here, from the text the reader already keeps, so an older import is
 * searchable too.
 */
export function searchDocument(documentId: number, query: string): DocumentSearchResult {
  const stored = readingStateRepo.listPages(documentId)
  seedNativeLayers(
    documentId,
    stored.filter(
      (p) => pageTextLayersRepo.latestPageTextLayer(pageIdOf(documentId, p.page)) === null,
    ),
  )
  const layers: PageTextLayer[] = []
  const stalePages: number[] = []
  for (const p of stored) {
    const layer = pageTextLayersRepo.latestPageTextLayer(pageIdOf(documentId, p.page))
    if (!layer) continue
    if (searchAnswer(layer) === 'stale') stalePages.push(p.page)
    else layers.push(layer)
  }
  const found = searchLayers(layers, query)
  if (found.status === 'too-short')
    return { status: 'too-short', minimum: found.minimum, total: 0, stalePages, groups: [] }
  if (found.status === 'no-text-yet')
    return { status: 'no-text-yet', total: 0, stalePages, groups: [] }
  const byId = new Map(layers.map((l) => [l.pageId, l]))
  return {
    status: 'ok',
    total: found.total,
    stalePages,
    groups: found.groups.map((g) => {
      const layer = byId.get(g.pageId)!
      return {
        page: Number(g.pageId.split(':')[1]),
        count: g.count,
        hits: g.hits.map((h) => ({
          kind: h.kind,
          ...(h.band ? { band: h.band } : {}),
          context: h.context,
          matchStart: h.matchStart,
          matchLength: h.matchLength,
          offset: h.offset,
          box: boxAtOffset(layer, h.offset),
          ...(h.kind === 'recognized'
            ? (() => {
                const note = citationNote({
                  pageNumber: Number(g.pageId.split(':')[1]),
                  kind: 'recognized',
                  noteOff: false,
                })
                return note ? { noteKey: note.key } : {}
              })()
            : {}),
        })),
      }
    }),
  }
}
