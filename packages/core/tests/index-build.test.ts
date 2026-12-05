import { describe, expect, it } from 'vitest'
import {
  BUILD_BATCH_SIZE,
  STALL_AFTER_MS,
  buildSummary,
  cancelBuild,
  estimateBuild,
  failedPages,
  finishBuild,
  isStalled,
  markStalled,
  planBatches,
  progressLine,
  recordPage,
  reportsNoChanges,
  stallReport,
  startBuild,
  type BuildProgress,
} from '../src/link-index/build'
import type { IndexRow } from '../src/link-index/storage'

function row(pageId: string, line = 1): IndexRow {
  return {
    workspaceId: 'ws',
    pageId,
    targetKind: 'page',
    targetId: 'target',
    linkType: 'link',
    context: 'body',
    displayText: 'target',
    line,
    contentHash: `h-${pageId}`,
  }
}

function build(pagesTotal = 2): BuildProgress {
  return startBuild({ buildId: 'b1', workspaceId: 'ws', pagesTotal, at: 0 })
}

describe('batch planning', () => {
  it('reads pages in id order in batches of 200', () => {
    const ids = Array.from({ length: 401 }, (_, i) => `p${String(i).padStart(3, '0')}`)
    const batches = planBatches([...ids].reverse())
    expect(batches.map((batch) => batch.length)).toEqual([200, 200, 1])
    expect(batches[0]![0]).toBe('p000')
    expect(batches[2]![0]).toBe('p400')
  })

  it('uses a batch size that keeps a large workspace out of memory', () => {
    expect(BUILD_BATCH_SIZE).toBe(200)
  })

  it('returns no batches for an empty workspace', () => {
    expect(planBatches([])).toEqual([])
  })
})

describe('build estimate', () => {
  it('gives pages, rows and an estimate in seconds', () => {
    const estimate = estimateBuild(400)
    expect(estimate.pages).toBe(400)
    expect(estimate.rows).toBe(2400)
    expect(estimate.seconds).toBe(10)
    expect(estimate.params.pages).toBe(400)
  })
})

describe('build progress', () => {
  it('starts running with nothing done', () => {
    const progress = build()
    expect(progress.state).toBe('running')
    expect(progress.pagesDone).toBe(0)
    expect(progress.applied).toBe(false)
  })

  it('counts a changed page and its rows', () => {
    const progress = recordPage(
      build(),
      { pageId: 'p1', contentHash: 'h1', rows: [row('p1')] },
      null,
      10,
    )
    expect(progress.pagesDone).toBe(1)
    expect(progress.pagesChanged).toBe(1)
    expect(progress.rowsWritten).toBe(1)
    expect(progress.lastPageId).toBe('p1')
  })

  it('skips a page whose hash is unchanged', () => {
    const progress = recordPage(
      build(),
      { pageId: 'p1', contentHash: 'h1', rows: [row('p1')] },
      'h1',
      10,
    )
    expect(progress.pagesSkipped).toBe(1)
    expect(progress.pagesChanged).toBe(0)
    expect(progress.rowsWritten).toBe(0)
  })

  it('records a parse error and continues', () => {
    let progress = recordPage(
      build(),
      { pageId: 'p1', contentHash: 'h1', rows: [], error: 'unclosed embed' },
      null,
      10,
    )
    progress = recordPage(
      progress,
      { pageId: 'p2', contentHash: 'h2', rows: [row('p2')] },
      null,
      20,
    )
    expect(progress.failures).toEqual([{ pageId: 'p1', reason: 'unclosed embed' }])
    expect(progress.pagesDone).toBe(2)
    expect(progress.pagesChanged).toBe(1)
  })

  it('ignores a page after the build was cancelled', () => {
    const cancelled = cancelBuild(build(), 5)
    const after = recordPage(
      cancelled,
      { pageId: 'p1', contentHash: 'h1', rows: [row('p1')] },
      null,
      10,
    )
    expect(after).toBe(cancelled)
  })

  it('reports zero changes on a second pass over unchanged content', () => {
    let first = build(1)
    first = recordPage(first, { pageId: 'p1', contentHash: 'h1', rows: [row('p1')] }, null, 10)
    first = finishBuild(first, 20)
    expect(reportsNoChanges(first)).toBe(false)

    let second = build(1)
    second = recordPage(second, { pageId: 'p1', contentHash: 'h1', rows: [row('p1')] }, 'h1', 30)
    second = finishBuild(second, 40)
    expect(second.pagesChanged).toBe(0)
    expect(reportsNoChanges(second)).toBe(true)
  })

  it('summarizes changed, skipped, failed and rows', () => {
    let progress = build(3)
    progress = recordPage(
      progress,
      { pageId: 'p1', contentHash: 'h1', rows: [row('p1')] },
      null,
      10,
    )
    progress = recordPage(
      progress,
      { pageId: 'p2', contentHash: 'h2', rows: [], error: 'bad' },
      null,
      20,
    )
    progress = recordPage(progress, { pageId: 'p3', contentHash: 'h3', rows: [] }, 'h3', 30)
    expect(buildSummary(progress)).toMatchObject({ changed: 1, skipped: 1, failed: 1, rows: 1 })
  })
})

describe('stall and cancel', () => {
  it('is not stalled before the minute is up', () => {
    const progress = recordPage(build(), { pageId: 'p1', contentHash: 'h1', rows: [] }, null, 1000)
    expect(isStalled(progress, 1000 + STALL_AFTER_MS)).toBe(false)
    expect(isStalled(progress, 1001 + STALL_AFTER_MS)).toBe(true)
  })

  it('names the last page id when stalled', () => {
    let progress = recordPage(build(), { pageId: 'p1', contentHash: 'h1', rows: [] }, null, 0)
    progress = markStalled(progress, STALL_AFTER_MS + 1)
    expect(progress.state).toBe('stalled')
    expect(stallReport(progress)).toEqual({
      key: 'index.build.stalled',
      params: { pageId: 'p1' },
    })
  })

  it('has no stall report while running', () => {
    expect(stallReport(build())).toBeNull()
  })

  it('keeps the previous index usable after a cancel', () => {
    let progress = recordPage(
      build(),
      { pageId: 'p1', contentHash: 'h1', rows: [row('p1')] },
      null,
      10,
    )
    progress = cancelBuild(progress, 20)
    expect(progress.state).toBe('cancelled')
    expect(progress.applied).toBe(false)
    expect(progress.finishedAt).toBe(20)
  })

  it('does not finish a cancelled build', () => {
    const cancelled = cancelBuild(build(), 5)
    expect(finishBuild(cancelled, 10)).toBe(cancelled)
  })

  it('does not cancel a finished build', () => {
    const finished = finishBuild(build(), 5)
    expect(finished.applied).toBe(true)
    expect(cancelBuild(finished, 10)).toBe(finished)
  })

  it('reports progress as pages done out of total', () => {
    const progress = recordPage(build(4), { pageId: 'p1', contentHash: 'h1', rows: [] }, null, 0)
    expect(progressLine(progress)).toEqual({
      key: 'index.build.progress',
      params: { done: 1, total: 4 },
    })
    expect(progressLine(finishBuild(progress, 5)).key).toBe('index.build.done')
  })

  it('lists failed pages without exposing the internal list', () => {
    const progress = recordPage(
      build(),
      { pageId: 'p1', contentHash: 'h1', rows: [], error: 'bad' },
      null,
      0,
    )
    const listed = failedPages(progress)
    listed.push({ pageId: 'p2', reason: 'x' })
    expect(progress.failures).toHaveLength(1)
  })
})
