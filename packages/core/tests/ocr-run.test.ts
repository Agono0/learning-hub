import { describe, expect, it } from 'vitest'
import {
  LARGE_RUN_PAGES,
  beginPage,
  continuesInBackground,
  defaultRange,
  estimateRunMs,
  finishPage,
  needsConfirmation,
  progress,
  remainingPages,
  requestCancel,
  retryPage,
  startRun,
  takeNotice,
  type OcrRun,
} from '../src/ocr/run'

const documentPages = [
  { pageId: 'p1', hasText: true },
  { pageId: 'p2', hasText: false },
  { pageId: 'p3', hasText: false },
  { pageId: 'p4', hasText: true },
]

function makeRun(overrides: Partial<Parameters<typeof startRun>[0]> = {}): OcrRun {
  const result = startRun({
    id: 'run-1',
    documentId: 'doc-1',
    language: 'ar',
    documentPages,
    nowMs: 1000,
    ...overrides,
  })
  if (!result.ok) throw new Error(`start refused: ${result.reason}`)
  return result.run
}

describe('TLR-002 a recognition run', () => {
  it('rule 2: the default range is the pages without text', () => {
    expect(defaultRange(documentPages)).toEqual(['p2', 'p3'])
    expect(makeRun().pages.map((p) => p.pageId)).toEqual(['p2', 'p3'])
  })

  it('rule 2: a range the user picked is used as picked, in page order', () => {
    expect(makeRun({ pageIds: ['p4', 'p1'] }).pages.map((p) => p.pageId)).toEqual(['p1', 'p4'])
  })

  it('refuses a range with nothing to recognize', () => {
    const empty = startRun({
      id: 'r',
      documentId: 'doc-1',
      language: 'ar',
      documentPages: [{ pageId: 'p1', hasText: true }],
      nowMs: 0,
    })
    expect(empty).toEqual({ ok: false, reason: 'empty-range' })
  })

  it('rule 7: a second run over a covered range is refused and the active run is named', () => {
    const active = makeRun()
    const again = startRun({
      id: 'run-2',
      documentId: 'doc-1',
      language: 'ar',
      documentPages,
      activeRun: active,
      nowMs: 2000,
    })
    expect(again).toEqual({ ok: false, reason: 'active-run', activeRunId: 'run-1' })
  })

  it('rule 7: a range the active run does not cover is allowed', () => {
    const other = startRun({
      id: 'run-2',
      documentId: 'doc-1',
      language: 'ar',
      pageIds: ['p4'],
      documentPages,
      activeRun: makeRun(),
      nowMs: 2000,
    })
    expect(other.ok).toBe(true)
  })

  it('rule 8: over 200 pages asks once, and the estimate is a duration', () => {
    expect(needsConfirmation(LARGE_RUN_PAGES)).toBe(false)
    expect(needsConfirmation(LARGE_RUN_PAGES + 1)).toBe(true)
    expect(estimateRunMs(0)).toBe(0)
    expect(estimateRunMs(40)).toBe(40 * 900)
  })

  it('rule 3: progress counts pages done and names the page in flight', () => {
    // The state a freshly started run is in, read from the run instead of typed.
    const startedState = makeRun().state
    let active = beginPage(makeRun(), 'p2')
    expect(progress(active).currentPageId).toBe('p2')
    active = finishPage(active, 'p2', { ok: true, confidence: 0.9 }, 2000)
    expect(progress(active)).toEqual({ done: 1, failed: 0, total: 2, currentPageId: null })
    expect(remainingPages(active)).toEqual(['p3'])
  })

  it('rule 6: a failed page does not stop the run, and its retry is its own', () => {
    // The state a freshly started run is in, read from the run instead of typed.
    const startedState = makeRun().state
    let active = beginPage(makeRun(), 'p2')
    active = finishPage(active, 'p2', { ok: false }, 2000)
    expect(active.pages[0]!.state).toBe('failed')
    expect(active.state).toBe(startedState)
    active = beginPage(active, 'p3')
    active = finishPage(active, 'p3', { ok: true, confidence: 0.5 }, 3000)
    expect(active.state).toBe('done')
    expect(progress(active)).toEqual({ done: 1, failed: 1, total: 2, currentPageId: null })
    const retried = retryPage(active, 'p2')
    expect(retried.pages[0]!.state).toBe('pending')
    expect(retried.state).toBe(startedState)
    expect(retried.finishedAtMs).toBeNull()
    expect(retryPage(active, 'p3')).toEqual(active)
  })

  it('rule 4: cancel stops after the current page and keeps what is done', () => {
    let active = beginPage(makeRun(), 'p2')
    active = finishPage(active, 'p2', { ok: true, confidence: 0.8 }, 2000)
    active = beginPage(active, 'p3')
    active = requestCancel(active, 2100)
    expect(active.state).toBe('cancelling')
    active = finishPage(active, 'p3', { ok: true, confidence: 0.8 }, 2500)
    expect(active.state).toBe('cancelled')
    expect(active.pages.map((p) => p.state)).toEqual(['done', 'done'])
    expect(active.finishedAtMs).toBe(2500)
  })

  it('rule 4: cancel with nothing in flight stops at once and keeps the done pages', () => {
    const cancelled = requestCancel(makeRun(), 5000)
    expect(cancelled.state).toBe('cancelled')
    expect(cancelled.pages.map((p) => p.state)).toEqual(['pending', 'pending'])
  })

  it('rule 5: a run outlives the screen and owes one notice', () => {
    expect(continuesInBackground(makeRun())).toBe(true)
    let active = beginPage(makeRun(), 'p2')
    active = finishPage(active, 'p2', { ok: true, confidence: 0.9 }, 2000)
    active = beginPage(active, 'p3')
    active = finishPage(active, 'p3', { ok: true, confidence: 0.9 }, 3000)
    expect(continuesInBackground(active)).toBe(false)
    expect(active.noticePending).toBe(true)
    const first = takeNotice(active)
    expect(first.notice).toBe(true)
    expect(takeNotice(first.run).notice).toBe(false)
  })

  it('a page cannot be finished twice', () => {
    let active = beginPage(makeRun(), 'p2')
    active = finishPage(active, 'p2', { ok: true, confidence: 0.9 }, 2000)
    expect(finishPage(active, 'p2', { ok: false }, 3000)).toEqual(active)
  })
})
