/**
 * A recognition run over a page range (spec 18/15 TLR-002).
 *
 * The user starts recognition for a range, watches a per page count, and can cancel; a page that
 * fails is marked failed and the run carries on (rule 6). This module is the run as a value: every
 * function takes a run and returns the next one, so a worker, a route and a test drive the same
 * rules without a model, a timer or a database. No recognition happens here.
 *
 * The pages the run should cover default to the ones without text (rule 2), a second run over the
 * same range is refused while one is active and the active run is named (rule 7), and a range over
 * 200 pages asks once before starting with an estimate that says it is an estimate (rule 8).
 *
 * Running on the device and never uploading a page image without consent is TLR-007, and `consent.ts`
 * answers it; this module never decides a path to a server.
 */

export type OcrPageRunState = 'pending' | 'running' | 'done' | 'failed'

export interface OcrRunPage {
  pageId: string
  /** True when the page already carries text, so a default range leaves it out (rule 2). */
  hasText: boolean
  state: OcrPageRunState
  /** Mean word confidence of the finished page, 0..1; null until it finishes (TLR-005). */
  confidence: number | null
}

export type OcrRunState = 'running' | 'cancelling' | 'done' | 'cancelled'

export interface OcrRun {
  id: string
  documentId: string
  /** The language this run recognizes; chosen per document, never guessed from direction (TLR-005 rule 3). */
  language: string
  state: OcrRunState
  pages: OcrRunPage[]
  startedAtMs: number
  finishedAtMs: number | null
  /** Rule 5: a run finishes after the reader leaves the document, and the notice waits for them. */
  noticePending: boolean
  /** The model that produced the text, kept on the run so a re-run is comparable. */
  modelVersion: string | null
}

/** Rule 8: a range over this many pages asks once before starting. */
export const LARGE_RUN_PAGES = 200

/** Rule 8: what the estimate assumes per page, in milliseconds, for a mid range phone. */
export const PER_PAGE_ESTIMATE_MS = 900

export interface StartRunInput {
  id: string
  documentId: string
  language: string
  /** The pages the user picked; empty means "the pages without text". */
  pageIds?: readonly string[]
  /** Every page of the document, in page order, with what is already known about its text. */
  documentPages: readonly Omit<OcrRunPage, 'state' | 'confidence'>[]
  /** The run already in flight for this document, when there is one. */
  activeRun?: OcrRun | null
  nowMs: number
  modelVersion?: string | null
}

export type StartRunResult =
  | { ok: true; run: OcrRun }
  | { ok: false; reason: 'empty-range' }
  | { ok: false; reason: 'active-run'; activeRunId: string }

/** Rule 2: the pages a run covers when the user does not pick a range: the ones without text. */
export function defaultRange(pages: readonly Omit<OcrRunPage, 'state' | 'confidence'>[]): string[] {
  return pages.filter((p) => !p.hasText).map((p) => p.pageId)
}

/** Rule 8: true when the range is big enough that the run asks once first. */
export function needsConfirmation(pageCount: number): boolean {
  return pageCount > LARGE_RUN_PAGES
}

/** Rule 8: the estimate shown before a large run. It is a duration and it is labelled an estimate. */
export function estimateRunMs(pageCount: number, perPageMs = PER_PAGE_ESTIMATE_MS): number {
  if (!Number.isFinite(pageCount) || pageCount <= 0) return 0
  return Math.round(pageCount * perPageMs)
}

/**
 * Rule 7: one run per document at a time, and a second request over a range the active run already
 * covers is refused with the active run named. Rule 2 gives the range when none was picked.
 */
export function startRun(input: StartRunInput): StartRunResult {
  const wanted =
    input.pageIds && input.pageIds.length > 0
      ? [...input.pageIds]
      : defaultRange(input.documentPages)
  const chosen = new Set(wanted)
  const pages: OcrRunPage[] = input.documentPages
    .filter((p) => chosen.has(p.pageId))
    .map((p) => ({ ...p, state: 'pending', confidence: null }))
  if (pages.length === 0) return { ok: false, reason: 'empty-range' }
  const active = input.activeRun
  if (active && active.state !== 'done' && active.state !== 'cancelled') {
    const covered = active.pages.some((p) => chosen.has(p.pageId))
    if (covered) return { ok: false, reason: 'active-run', activeRunId: active.id }
  }
  return {
    ok: true,
    run: {
      id: input.id,
      documentId: input.documentId,
      language: input.language,
      state: 'running',
      pages,
      startedAtMs: input.nowMs,
      finishedAtMs: null,
      noticePending: false,
      modelVersion: input.modelVersion ?? null,
    },
  }
}

function patchPage(run: OcrRun, pageId: string, patch: Partial<OcrRunPage>): OcrRun {
  return { ...run, pages: run.pages.map((p) => (p.pageId === pageId ? { ...p, ...patch } : p)) }
}

/** Rule 3: the page being recognized, named so progress can be per page and the count can run. */
export function beginPage(run: OcrRun, pageId: string): OcrRun {
  if (run.state !== 'running') return run
  return patchPage(run, pageId, { state: 'running' })
}

/**
 * Rule 6: a page that fails is marked failed and the run continues; the retry is per page. Rule 4:
 * once cancelling, the page in flight is the last one, and the pages already done are kept.
 */
export function finishPage(
  run: OcrRun,
  pageId: string,
  result: { ok: true; confidence: number | null } | { ok: false },
  nowMs: number,
): OcrRun {
  const page = run.pages.find((p) => p.pageId === pageId)
  if (!page || page.state === 'done') return run
  let next = patchPage(run, pageId, {
    state: result.ok ? 'done' : 'failed',
    confidence: result.ok ? result.confidence : null,
  })
  if (next.state === 'cancelling') {
    next = { ...next, state: 'cancelled', finishedAtMs: nowMs, noticePending: true }
  } else if (next.pages.every((p) => p.state === 'done' || p.state === 'failed')) {
    next = { ...next, state: 'done', finishedAtMs: nowMs, noticePending: true }
  }
  return next
}

/** Rule 4: cancel asks the run to stop after the current page; nothing in flight is thrown away. */
export function requestCancel(run: OcrRun, nowMs: number): OcrRun {
  if (run.state !== 'running') return run
  if (!run.pages.some((p) => p.state === 'running')) {
    return { ...run, state: 'cancelled', finishedAtMs: nowMs, noticePending: true }
  }
  return { ...run, state: 'cancelling' }
}

/** Rule 6: retry one failed page without starting a new run. */
export function retryPage(run: OcrRun, pageId: string): OcrRun {
  const page = run.pages.find((p) => p.pageId === pageId)
  if (!page || page.state !== 'failed') return run
  const next = patchPage(run, pageId, { state: 'pending', confidence: null })
  return next.state === 'cancelled' || next.state === 'done'
    ? { ...next, state: 'running', finishedAtMs: null }
    : next
}

/** Rule 3: the running count the progress row shows, with the page in flight named. */
export function progress(run: OcrRun): {
  done: number
  failed: number
  total: number
  currentPageId: string | null
} {
  const current = run.pages.find((p) => p.state === 'running')
  return {
    done: run.pages.filter((p) => p.state === 'done').length,
    failed: run.pages.filter((p) => p.state === 'failed').length,
    total: run.pages.length,
    currentPageId: current ? current.pageId : null,
  }
}

/** Rule 5: true while the run outlives the document screen, which is what keeps it going. */
export function continuesInBackground(run: OcrRun): boolean {
  return run.state === 'running' || run.state === 'cancelling'
}

/** Rule 5: the one notice a finished background run owes, taken once. */
export function takeNotice(run: OcrRun): { run: OcrRun; notice: boolean } {
  if (!run.noticePending) return { run, notice: false }
  return { run: { ...run, noticePending: false }, notice: true }
}

/** The pages still to do, in page order. */
export function remainingPages(run: OcrRun): string[] {
  return run.pages.filter((p) => p.state === 'pending').map((p) => p.pageId)
}
