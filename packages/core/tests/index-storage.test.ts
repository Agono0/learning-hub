import { describe, expect, it } from 'vitest'
import {
  INDEX_ROW_FIELDS,
  PRUNE_BATCH_SIZE,
  SIZE_BUDGET_BYTES_PER_PAGE,
  backlinkCount,
  diagnostics,
  planPrune,
  pruneBatches,
  rowBytes,
  rowKey,
  rowShapeOk,
  sizeReport,
} from '../src/link-index/storage'
import type { IndexRow } from '../src/link-index/storage'

function row(pageId: string, overrides: Partial<IndexRow> = {}): IndexRow {
  return {
    workspaceId: 'ws',
    pageId,
    targetKind: 'page',
    targetId: 'target',
    linkType: 'link',
    context: 'body',
    displayText: 'target',
    line: 1,
    contentHash: 'h',
    ...overrides,
  }
}

describe('row shape', () => {
  it('has no body or snippet field', () => {
    const fields: string[] = [...INDEX_ROW_FIELDS]
    expect(fields).not.toContain('body')
    expect(fields).not.toContain('snippet')
    expect(rowShapeOk(row('p1'))).toBe(true)
  })

  it('rejects a row carrying a body', () => {
    const withBody = { ...row('p1'), body: 'full page text' } as unknown as IndexRow
    expect(rowShapeOk(withBody)).toBe(false)
  })

  it('identifies an occurrence by page, target, line and context', () => {
    expect(rowKey(row('p1'))).not.toBe(rowKey(row('p1', { line: 2 })))
    expect(rowKey(row('p1'))).toBe(rowKey(row('p1')))
    expect(rowKey(row('p1'))).not.toBe(rowKey(row('p2')))
  })

  it('costs bytes without counting a body', () => {
    const small = rowBytes(row('p1'))
    const large = rowBytes(row('p1', { displayText: 'x'.repeat(200) }))
    expect(small).toBeGreaterThan(0)
    expect(large).toBeGreaterThan(small)
  })
})

describe('backlinks', () => {
  it('counts five links from one page to one target as one backlink', () => {
    const rows = [1, 2, 3, 4, 5].map((line) => row('p1', { line }))
    expect(rows).toHaveLength(5)
    expect(backlinkCount(rows)).toBe(1)
  })

  it('counts one backlink per source page', () => {
    expect(backlinkCount([row('a'), row('a', { line: 2 }), row('b')])).toBe(2)
  })

  it('counts a block target separately from a page target', () => {
    expect(backlinkCount([row('a'), row('a', { targetKind: 'block', targetId: 'b1' })])).toBe(2)
  })
})

describe('size report', () => {
  it('reports rows, pages and the average per page', () => {
    const report = sizeReport([row('p1'), row('p1', { line: 2 }), row('p2')], 2)
    expect(report.rows).toBe(3)
    expect(report.pages).toBe(2)
    expect(report.avgRows).toBe(1.5)
    expect(report.overBudget).toBe(false)
  })

  it('flags a workspace over the per page budget', () => {
    const heavy = row('p1', { displayText: 'x'.repeat(SIZE_BUDGET_BYTES_PER_PAGE + 200) })
    expect(sizeReport([heavy], 1).overBudget).toBe(true)
  })

  it('handles an empty index', () => {
    const report = sizeReport([], 0)
    expect(report.avgRows).toBe(0)
    expect(report.avgBytes).toBe(0)
    expect(report.overBudget).toBe(false)
  })
})

describe('pruning', () => {
  const status = (pageId: string): 'active' | 'trashed' | 'purged' =>
    pageId === 'gone' ? 'purged' : pageId === 'trash' ? 'trashed' : 'active'

  it('prunes rows of a purged source page only', () => {
    const plan = planPrune({
      rows: [row('live'), row('trash'), row('gone')],
      pageStatus: status,
      buildRunning: false,
    })
    expect('prune' in plan && plan.prune).toEqual(['ws|gone|page|target|1|body'])
    expect('kept' in plan && plan.kept).toBe(2)
  })

  it('never prunes on trash, so a restore needs no rebuild', () => {
    const plan = planPrune({
      rows: [row('trash')],
      pageStatus: status,
      buildRunning: false,
    })
    expect('prune' in plan && plan.count).toBe(0)
  })

  it('keeps an unresolved row whose target was purged', () => {
    const plan = planPrune({
      rows: [row('live', { targetId: 'gone' })],
      pageStatus: status,
      buildRunning: false,
    })
    expect('kept' in plan && plan.kept).toBe(1)
  })

  it('refuses to prune while a build runs', () => {
    expect(planPrune({ rows: [row('gone')], pageStatus: status, buildRunning: true })).toEqual({
      refused: 'build-running',
    })
  })

  it('splits a prune into batches of 1000 rows', () => {
    const ids = Array.from({ length: 2500 }, (_, i) => `k${i}`)
    expect(pruneBatches(ids).map((batch) => batch.length)).toEqual([1000, 1000, 500])
    expect(PRUNE_BATCH_SIZE).toBe(1000)
  })
})

describe('diagnostics', () => {
  it('shows rows, pages, average and the last prune time', () => {
    const report = diagnostics([row('p1'), row('p2')], 2, 1234)
    expect(report.rows).toBe(2)
    expect(report.pages).toBe(2)
    expect(report.avgRows).toBe(1)
    expect(report.lastPruneAt).toBe(1234)
  })

  it('shows no prune time before the first prune', () => {
    expect(diagnostics([], 0, null).lastPruneAt).toBeNull()
  })
})
