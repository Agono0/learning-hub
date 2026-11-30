import { describe, expect, it } from 'vitest'
import {
  inboundRowKeys,
  indexWorkFor,
  planBlockMove,
  planDelete,
  planRename,
  planSave,
  saveOutcome,
  serializeSaves,
} from '../src/link-index/incremental'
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

describe('what a save has to index', () => {
  it('re-parses the body when the body changed', () => {
    expect(
      indexWorkFor({ pageId: 'p1', bodyChanged: true, propertyChanged: false, contentHash: 'h' }),
    ).toBe('full-reparse')
  })

  it('touches property rows when only a property changed', () => {
    expect(
      indexWorkFor({ pageId: 'p1', bodyChanged: false, propertyChanged: true, contentHash: 'h' }),
    ).toBe('property-rows')
  })

  it('does nothing when neither changed', () => {
    expect(
      indexWorkFor({ pageId: 'p1', bodyChanged: false, propertyChanged: false, contentHash: 'h' }),
    ).toBe('none')
  })
})

describe('save plan', () => {
  it('deletes and re-inserts in one transaction for a body change', () => {
    const plan = planSave(
      { pageId: 'p1', bodyChanged: true, propertyChanged: false, contentHash: 'h2' },
      [row('p1'), row('p1', { line: 4 })],
    )
    expect(plan.work).toBe('full-reparse')
    expect(plan.ops.map((op) => op.kind)).toEqual(['delete-page-rows', 'insert-rows'])
    expect(plan.rowCount).toBe(2)
  })

  it('leaves link rows alone for a property only save', () => {
    const plan = planSave(
      { pageId: 'p1', bodyChanged: false, propertyChanged: true, contentHash: 'h2' },
      [row('p1'), row('p1', { linkType: 'mention', targetId: 'tag' })],
    )
    expect(plan.ops).toHaveLength(1)
    expect(plan.ops[0]!.kind).toBe('insert-rows')
    expect(plan.rowCount).toBe(1)
  })

  it('plans nothing for a save that changed nothing', () => {
    const plan = planSave(
      { pageId: 'p1', bodyChanged: false, propertyChanged: false, contentHash: 'h2' },
      [row('p1')],
    )
    expect(plan).toEqual({ work: 'none', ops: [], rowCount: 0 })
  })
})

describe('rename', () => {
  it('retargets every inbound row in one statement and records the count', () => {
    const plan = planRename({
      pageId: 'p1',
      newTitle: 'New',
      inbound: [row('a'), row('b'), row('c')],
    })
    expect(plan.count).toBe(3)
    expect(plan.ops).toEqual([
      { kind: 'retarget-rows', fromPageId: 'p1', toPageId: 'p1', count: 3 },
    ])
    expect(plan.changeLog.params.count).toBe(3)
    expect(plan.changeLog.params.title).toBe('New')
  })

  it('plans no statement when nothing links to the page', () => {
    const plan = planRename({ pageId: 'p1', newTitle: 'New', inbound: [] })
    expect(plan.ops).toEqual([])
    expect(plan.count).toBe(0)
  })
})

describe('delete', () => {
  it('removes own rows and marks inbound links unresolved', () => {
    const plan = planDelete({
      pageId: 'p1',
      ownRows: [row('p1')],
      inboundRows: [row('a'), row('b')],
    })
    expect(plan.ops.map((op) => op.kind)).toEqual(['delete-page-rows', 'mark-unresolved'])
    expect(plan.unresolved).toBe(2)
  })

  it('only removes own rows when nothing points at the page', () => {
    const plan = planDelete({ pageId: 'p1', ownRows: [row('p1')], inboundRows: [] })
    expect(plan.ops).toHaveLength(1)
    expect(plan.unresolved).toBe(0)
  })
})

describe('block move', () => {
  it('moves the block page id and keeps its links', () => {
    const plan = planBlockMove({
      blockId: 'b1',
      fromPageId: 'p1',
      toPageId: 'p2',
      blockRows: [row('p1', { context: 'b1' }), row('p1', { context: 'b1', line: 2 })],
    })
    expect(plan.ops).toEqual([
      { kind: 'move-block', blockId: 'b1', fromPageId: 'p1', toPageId: 'p2' },
    ])
    expect(plan.moved).toBe(2)
  })
})

describe('serialized saves', () => {
  it('keeps the later save per page so the stored body wins', () => {
    expect(
      serializeSaves([
        { pageId: 'p1', seq: 1 },
        { pageId: 'p2', seq: 2 },
        { pageId: 'p1', seq: 3 },
      ]),
    ).toEqual([
      { pageId: 'p2', seq: 2 },
      { pageId: 'p1', seq: 3 },
    ])
  })

  it('keeps every page in order when they do not repeat', () => {
    expect(
      serializeSaves([
        { pageId: 'p2', seq: 2 },
        { pageId: 'p1', seq: 1 },
      ]),
    ).toEqual([
      { pageId: 'p1', seq: 1 },
      { pageId: 'p2', seq: 2 },
    ])
  })
})

describe('save outcome', () => {
  it('commits when the index update succeeded', () => {
    expect(saveOutcome({ ok: true })).toEqual({ committed: true })
  })

  it('rolls the save back with the reason when indexing failed', () => {
    expect(saveOutcome({ ok: false, reason: 'parse error' })).toEqual({
      committed: false,
      key: 'index.save.rolled-back',
      params: { reason: 'parse error' },
    })
  })

  it('rolls back with a generic reason when none is given', () => {
    const outcome = saveOutcome({ ok: false })
    expect(outcome.committed).toBe(false)
    expect('params' in outcome && outcome.params.reason).toBe('unknown')
  })
})

describe('inbound row keys', () => {
  it('gives one key per occurrence', () => {
    expect(inboundRowKeys([row('a', { line: 1 }), row('a', { line: 2 })])).toEqual([
      'ws|a|page|target|1|body',
      'ws|a|page|target|2|body',
    ])
  })
})
