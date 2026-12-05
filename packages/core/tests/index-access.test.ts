import { describe, expect, it } from 'vitest'
import {
  backlinkLabel,
  backlinkSummary,
  bumpAclVersion,
  countCacheKey,
  countCacheValid,
  filterRows,
  repairNote,
  resolveForViewer,
  workspaceAccess,
  type Viewer,
} from '../src/link-index/access'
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

function viewer(visible: readonly string[], member = true): Viewer {
  const allowed = new Set(visible)
  return {
    userId: 'u1',
    canRead: (pageId) => allowed.has(pageId),
    memberOf: () => member,
  }
}

describe('workspace access', () => {
  it('denies a workspace the viewer is not a member of', () => {
    expect(workspaceAccess(viewer(['p1'], false), 'ws')).toBe('denied')
    expect(workspaceAccess(viewer(['p1']), 'ws')).toBe('ok')
  })

  it('returns no rows at all for a denied workspace, not an empty result set', () => {
    expect(filterRows([row('p1')], viewer(['p1'], false), 'ws')).toEqual([])
  })
})

describe('read filtering', () => {
  it('keeps only readable sources in the requested workspace', () => {
    const rows = [row('p1'), row('secret'), row('p2', { workspaceId: 'other' })]
    expect(filterRows(rows, viewer(['p1']), 'ws').map((r) => r.pageId)).toEqual(['p1'])
  })

  it('applies at read time, so a permission change needs no rebuild', () => {
    const rows = [row('p1'), row('secret')]
    expect(filterRows(rows, viewer(['p1']), 'ws')).toHaveLength(1)
    expect(filterRows(rows, viewer(['p1', 'secret']), 'ws')).toHaveLength(2)
    expect(filterRows(rows, viewer(['p1']), 'ws')).toHaveLength(1)
  })
})

describe('backlink counts', () => {
  it('counts only sources the viewer can read and marks that more exist', () => {
    const rows = ['p1', 'p2', 'p3', 'p4', 'secret1', 'secret2'].map((pageId) => row(pageId))
    const summary = backlinkSummary({
      rows,
      viewer: viewer(['p1', 'p2', 'p3', 'p4']),
      workspaceId: 'ws',
      targetPageId: 'hub',
    })
    expect(summary.visible).toBe(4)
    expect(summary.hidden).toBe(true)
    expect(summary.params).toEqual({ visible: 4 })
    expect(Object.keys(summary)).not.toContain('hiddenCount')
  })

  it('never shows how many hidden pages exist', () => {
    const rows = ['p1', 's1', 's2', 's3', 's4', 's5'].map((pageId) => row(pageId))
    const summary = backlinkSummary({
      rows,
      viewer: viewer(['p1']),
      workspaceId: 'ws',
      targetPageId: 'hub',
    })
    expect(summary.visible).toBe(1)
    expect(JSON.stringify(summary)).not.toContain('5')
  })

  it('labels a limited count as visible with more', () => {
    const summary = backlinkSummary({
      rows: [row('p1'), row('secret')],
      viewer: viewer(['p1']),
      workspaceId: 'ws',
      targetPageId: 'hub',
    })
    expect(backlinkLabel(summary)).toEqual({
      key: 'index.backlinks.visible-more',
      params: { visible: 1 },
    })
  })

  it('counts one backlink per source page', () => {
    const summary = backlinkSummary({
      rows: [row('p1', { line: 1 }), row('p1', { line: 2 })],
      viewer: viewer(['p1']),
      workspaceId: 'ws',
      targetPageId: 'hub',
    })
    expect(summary.visible).toBe(1)
    expect(summary.hidden).toBe(false)
    expect(backlinkLabel(summary).key).toBe('index.backlinks.visible')
  })
})

describe('unreadable targets', () => {
  it('reads as unresolved for a viewer who cannot read the target', () => {
    expect(
      resolveForViewer({ targetPageId: 'secret', ambiguous: false, viewer: viewer(['p1']) }),
    ).toBe('unresolved')
  })

  it('reads as resolved when the viewer can read it', () => {
    expect(resolveForViewer({ targetPageId: 'p1', ambiguous: false, viewer: viewer(['p1']) })).toBe(
      'resolved',
    )
  })

  it('keeps an ambiguity an ambiguity', () => {
    expect(resolveForViewer({ targetPageId: null, ambiguous: true, viewer: viewer([]) })).toBe(
      'ambiguous',
    )
  })

  it('is unresolved with no target at all', () => {
    expect(resolveForViewer({ targetPageId: null, ambiguous: false, viewer: viewer([]) })).toBe(
      'unresolved',
    )
  })

  it('says the target may exist elsewhere in the repair report', () => {
    expect(repairNote(true).key).toBe('index.repair.may-exist-elsewhere')
    expect(repairNote(false).key).toBe('index.repair.missing')
  })
})

describe('count cache', () => {
  it('keys a count by workspace, page, viewer and access version', () => {
    const key = countCacheKey({ workspaceId: 'ws', pageId: 'hub', viewerId: 'u1', aclVersion: 1 })
    expect(key).toBe('ws|hub|u1|1')
    expect(key).not.toBe(
      countCacheKey({ workspaceId: 'ws', pageId: 'hub', viewerId: 'u1', aclVersion: 2 }),
    )
  })

  it('invalidates a cached count when permissions change', () => {
    const entry = { pageId: 'hub', viewerId: 'u1', workspaceId: 'ws', aclVersion: 1, visible: 4 }
    expect(countCacheValid(entry, 1)).toBe(true)
    expect(countCacheValid(entry, bumpAclVersion(1))).toBe(false)
  })
})
