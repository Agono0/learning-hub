import { describe, expect, it } from 'vitest'
import {
  findReanchorCandidates,
  followMerge,
  followSplit,
  markOrphan,
  moveAnchor,
  orphanThreads,
  orphanView,
  reanchorThread,
  repairAfterReplace,
  repairAnchor,
} from '../src/comments/repair'
import type { Anchor, Thread } from '../src/comments/anchor'

const anchor: Anchor = { blockId: 'b1', startOffset: 10, endOffset: 20, quote: 'anchored text' }

function thread(overrides: Partial<Thread> = {}): Thread {
  return {
    id: 't1',
    pageId: 'p1',
    anchor,
    createdAt: 0,
    resolvedAt: null,
    resolvedBy: null,
    orphanedAt: null,
    comments: [],
    ...overrides,
  }
}

describe('offset shift', () => {
  it('shifts both offsets when text is inserted before the anchor', () => {
    expect(repairAnchor(anchor, { kind: 'insert', at: 2, text: 'abc' })).toEqual({
      status: 'moved',
      anchor: { ...anchor, startOffset: 13, endOffset: 23 },
    })
  })

  it('grows the range when text is inserted inside it', () => {
    expect(repairAnchor(anchor, { kind: 'insert', at: 15, text: 'xy' })).toEqual({
      status: 'moved',
      anchor: { ...anchor, endOffset: 22 },
    })
  })

  it('leaves the anchor alone when text is inserted after it', () => {
    expect(repairAnchor(anchor, { kind: 'insert', at: 30, text: 'xy' })).toEqual({
      status: 'unchanged',
      anchor,
    })
  })

  it('shifts both offsets back when text before the anchor is deleted', () => {
    expect(repairAnchor(anchor, { kind: 'delete', at: 0, length: 4 })).toEqual({
      status: 'moved',
      anchor: { ...anchor, startOffset: 6, endOffset: 16 },
    })
  })

  it('shrinks the range when text inside it is deleted', () => {
    expect(repairAnchor(anchor, { kind: 'delete', at: 12, length: 3 })).toEqual({
      status: 'moved',
      anchor: { ...anchor, endOffset: 17 },
    })
  })

  it('orphans the thread when the whole range is deleted', () => {
    expect(repairAnchor(anchor, { kind: 'delete', at: 10, length: 10 })).toEqual({
      status: 'orphaned',
    })
    expect(repairAnchor(anchor, { kind: 'delete', at: 5, length: 30 })).toEqual({
      status: 'orphaned',
    })
  })

  it('keeps a shrunk range when the delete starts before the anchor', () => {
    const result = repairAnchor(anchor, { kind: 'delete', at: 5, length: 10 })
    expect(result).toEqual({
      status: 'moved',
      anchor: { ...anchor, startOffset: 5, endOffset: 10 },
    })
  })

  it('leaves the anchor alone when the delete is after it', () => {
    expect(repairAnchor(anchor, { kind: 'delete', at: 25, length: 5 })).toEqual({
      status: 'unchanged',
      anchor,
    })
  })
})

describe('paste over the range', () => {
  it('keeps the anchor when the same text is pasted back', () => {
    expect(repairAfterReplace(anchor, { start: 10, end: 20, text: 'anchored text' })).toEqual({
      status: 'unchanged',
      anchor,
    })
  })

  it('repairs the anchor when different text replaces the range', () => {
    const result = repairAfterReplace(anchor, { start: 10, end: 20, text: 'other' })
    expect(result.status).toBe('moved')
    if (result.status !== 'moved') return
    expect(result.anchor.startOffset).toBe(10)
    expect(result.anchor.endOffset).toBe(15)
  })

  it('orphans the anchor when the range is replaced by nothing', () => {
    expect(repairAfterReplace(anchor, { start: 10, end: 20, text: '' })).toEqual({
      status: 'orphaned',
    })
  })
})

describe('block split and merge', () => {
  it('follows the right block when it holds the larger part of the quote', () => {
    const result = followSplit(anchor, { at: 12, leftBlockId: 'b1', rightBlockId: 'b2' })
    expect(result.part).toBe('right')
    expect(result.anchor).toEqual({ ...anchor, blockId: 'b2', startOffset: 0, endOffset: 8 })
  })

  it('stays on the left block when it holds the larger part', () => {
    const result = followSplit(anchor, { at: 18, leftBlockId: 'b1', rightBlockId: 'b2' })
    expect(result.part).toBe('left')
    expect(result.anchor.blockId).toBe('b1')
  })

  it('keeps a tie on the left, which is the earlier text', () => {
    const result = followSplit(anchor, { at: 15, leftBlockId: 'b1', rightBlockId: 'b2' })
    expect(result.part).toBe('left')
  })

  it('moves an anchor on the right block into merged offsets', () => {
    const right: Anchor = { blockId: 'b2', startOffset: 2, endOffset: 6, quote: 'text' }
    expect(followMerge(right, { leftBlockId: 'b1', rightBlockId: 'b2', leftLength: 10 })).toEqual({
      ...right,
      blockId: 'b1',
      startOffset: 12,
      endOffset: 16,
    })
  })

  it('leaves an anchor on the left block alone', () => {
    expect(followMerge(anchor, { leftBlockId: 'b1', rightBlockId: 'b2', leftLength: 10 })).toEqual(
      anchor,
    )
  })

  it('carries an anchor when its block moves', () => {
    expect(moveAnchor(anchor, 'b9')).toEqual({ ...anchor, blockId: 'b9' })
  })
})

describe('orphans', () => {
  it('keeps an orphan with its quote and two actions', () => {
    const orphan = markOrphan(thread(), 500)
    expect(orphan.orphanedAt).toBe(500)
    expect(orphanThreads([orphan, thread({ id: 't2' })])).toEqual([orphan])
    expect(orphanView(orphan)).toEqual({ quote: 'anchored text', actions: ['reanchor', 'delete'] })
  })

  it('is never removed on its own', () => {
    const orphan = markOrphan(thread(), 500)
    expect(orphanThreads([orphan])).toHaveLength(1)
  })
})

describe('reanchoring', () => {
  it('offers the first three matches of the quote', () => {
    const pageText = 'x anchored text y anchored text z anchored text w anchored text'
    const candidates = findReanchorCandidates(pageText, 'anchored text')
    expect(candidates).toHaveLength(3)
    expect(candidates[0]!.startOffset).toBe(2)
    expect(candidates[0]!.endOffset).toBe(15)
  })

  it('offers nothing when the quote is gone', () => {
    expect(findReanchorCandidates('nothing here', 'anchored text')).toEqual([])
  })

  it('offers nothing for an empty quote', () => {
    expect(findReanchorCandidates('text', '')).toEqual([])
  })

  it('clears the orphan mark and stores the chosen range', () => {
    const orphan = markOrphan(thread(), 500)
    const fixed = reanchorThread(orphan, { blockId: 'b3', startOffset: 4, endOffset: 9 })
    expect(fixed.orphanedAt).toBeNull()
    expect(fixed.anchor).toEqual({
      blockId: 'b3',
      startOffset: 4,
      endOffset: 9,
      quote: 'anchored text',
    })
  })
})
