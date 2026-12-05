import { describe, expect, it } from 'vitest'
import {
  LOCAL_REFRESH_AFTER_DAYS,
  addOfflineLink,
  canSync,
  countLabel,
  createLocalIndex,
  localOnlyNote,
  localReport,
  needsRefresh,
  pendingRows,
  reconcile,
  refreshLine,
  type LocalIndex,
  type LocalRow,
} from '../src/link-index/local'
import type { IndexRow } from '../src/link-index/storage'

function row(pageId: string, overrides: Partial<IndexRow> = {}): IndexRow {
  return {
    workspaceId: 'ws',
    pageId,
    targetKind: 'page',
    targetId: 'hub',
    linkType: 'link',
    context: 'body',
    displayText: 'hub',
    line: 1,
    contentHash: 'h',
    ...overrides,
  }
}

function localRow(
  pageId: string,
  pendingSync = false,
  overrides: Partial<IndexRow> = {},
): LocalRow {
  return { ...row(pageId, overrides), pendingSync }
}

function local(rows: LocalRow[] = [], overrides: Partial<LocalIndex> = {}): LocalIndex {
  return { ...createLocalIndex({ workspaceId: 'ws', at: 0, rows, pageIds: ['p1'] }), ...overrides }
}

describe('offline indexing', () => {
  it('indexes a link added offline at once and marks it pending sync', () => {
    const after = addOfflineLink(local(), row('p1', { line: 7 }))
    expect(after.rows).toHaveLength(1)
    expect(after.rows[0]!.pendingSync).toBe(true)
    expect(pendingRows(after)).toHaveLength(1)
  })

  it('replaces an earlier local row for the same occurrence', () => {
    const first = addOfflineLink(local(), row('p1'))
    const second = addOfflineLink(first, row('p1', { displayText: 'renamed' }))
    expect(second.rows).toHaveLength(1)
    expect(second.rows[0]!.displayText).toBe('renamed')
  })

  it('reports indexed and unavailable pages offline', () => {
    const report = localReport({
      local: local([localRow('p1'), localRow('p2')], { pageIds: ['p1', 'p2'] }),
      totalPages: 5,
      online: false,
    })
    expect(report.indexed).toBe(2)
    expect(report.unavailable).toBe(3)
    expect(report.key).toBe('index.local.report-offline')
  })

  it('has nothing unavailable while online', () => {
    const report = localReport({ local: local([localRow('p1')]), totalPages: 5, online: true })
    expect(report.unavailable).toBe(0)
    expect(report.key).toBe('index.local.report-online')
  })
})

describe('refresh and local only', () => {
  const day = 24 * 60 * 60 * 1000

  it('refreshes a local index older than seven days before serving', () => {
    const index = local([], { builtAt: 0 })
    expect(needsRefresh(index, LOCAL_REFRESH_AFTER_DAYS * day)).toBe(false)
    expect(needsRefresh(index, LOCAL_REFRESH_AFTER_DAYS * day + 1)).toBe(true)
  })

  it('never syncs a local only workspace', () => {
    expect(canSync(local())).toBe(true)
    expect(canSync(local([], { localOnly: true }))).toBe(false)
  })

  it('says the index is local only', () => {
    expect(localOnlyNote().key).toBe('index.local.only')
  })

  it('labels a refresh with the page count', () => {
    expect(refreshLine(3)).toEqual({ key: 'index.local.refreshed', params: { pages: 3 } })
  })
})

describe('reconciliation', () => {
  it('replaces local rows for changed pages instead of merging them', () => {
    const result = reconcile({
      local: local([localRow('p1'), localRow('p2')]),
      serverRows: [row('p1'), row('p1', { line: 2 })],
      changedPageIds: ['p1'],
    })
    expect(result.rows.filter((r) => r.pageId === 'p1')).toHaveLength(2)
    expect(result.rows.filter((r) => r.pageId === 'p2')).toHaveLength(1)
    expect(result.replaced).toBe(2)
    expect(result.rows.every((r) => r.pageId !== 'p1' || !r.pendingSync)).toBe(true)
  })

  it('does not double a link that exists on both sides', () => {
    const result = reconcile({
      local: local([localRow('p1', true)]),
      serverRows: [row('p1')],
      changedPageIds: ['p1'],
    })
    expect(result.rows).toHaveLength(1)
  })

  it('resolves a conflict to the server row and records the local one', () => {
    const result = reconcile({
      local: local([localRow('p1', true, { displayText: 'local parse' })]),
      serverRows: [row('p1', { displayText: 'server parse' })],
      changedPageIds: ['p1'],
    })
    expect(result.rows[0]!.displayText).toBe('server parse')
    expect(result.conflicts).toHaveLength(1)
    expect(result.conflicts[0]!.displayText).toBe('local parse')
  })

  it('leaves pages that did not change alone', () => {
    const result = reconcile({
      local: local([localRow('p9', true)]),
      serverRows: [row('p1')],
      changedPageIds: [],
    })
    expect(result.rows).toEqual([localRow('p9', true)])
    expect(result.replaced).toBe(0)
  })
})

describe('labels', () => {
  it('marks a count as local offline and as server online', () => {
    expect(countLabel(false).key).toBe('index.count.local')
    expect(countLabel(true).key).toBe('index.count.server')
  })
})
