import { describe, expect, it } from 'vitest'
import {
  COMMENT_EDIT_WINDOW_MS,
  isWithinEditWindow,
  remapAnchor,
  remapAnchors,
} from '../src/comments/anchor-remap'

const anchor = { blockId: 'b1', startOffset: 6, endOffset: 11, quote: 'world' }

describe('remapAnchor', () => {
  it('keeps a valid anchor at the mapped position', () => {
    const r = remapAnchor({
      anchor,
      mapped: { start: 8, end: 13 },
      blockText: 'hi all, world' + 'xx',
    })
    expect(r.state).toBe('valid')
    expect(r.anchor.startOffset).toBe(8)
  })
  it('moves to the quote when it occurs exactly once', () => {
    const r = remapAnchor({ anchor, mapped: { start: 0, end: 5 }, blockText: 'abc world' })
    expect(r.state).toBe('valid')
    expect(r.moved).toBe(true)
    expect(r.anchor.startOffset).toBe(4)
  })
  it('marks ambiguous when the quote repeats', () => {
    const r = remapAnchor({ anchor, mapped: { start: 2, end: 7 }, blockText: 'world and world' })
    expect(r.state).toBe('ambiguous')
    expect(r.anchor.startOffset).toBe(2)
  })
  it('orphans when the text is gone or the block is deleted', () => {
    expect(remapAnchor({ anchor, mapped: { start: 0, end: 3 }, blockText: 'nothing' }).state).toBe(
      'orphaned',
    )
    const gone = remapAnchor({ anchor, mapped: null, blockText: null })
    expect(gone.state).toBe('orphaned')
    expect(gone.anchor.quote).toBe('world')
  })
  it('counts code points for Arabic and emoji', () => {
    const a = { blockId: 'b', startOffset: 0, endOffset: 4, quote: 'مرحب' }
    const r = remapAnchor({ anchor: a, mapped: { start: 3, end: 7 }, blockText: '😀 ا مرحب' })
    expect(r.state).toBe('valid')
    expect(r.anchor.startOffset).toBe(4)
  })
  it('remaps 1,000 anchors under 50 ms', () => {
    const text = 'x'.repeat(200) + ' world'
    const inputs = Array.from({ length: 1000 }, () => ({
      anchor,
      mapped: { start: 206, end: 211 },
      blockText: text,
    }))
    const t = performance.now()
    remapAnchors(inputs)
    expect(performance.now() - t).toBeLessThan(50)
  })
})

describe('edit window', () => {
  it('closes at 24 hours', () => {
    expect(isWithinEditWindow(0, COMMENT_EDIT_WINDOW_MS - 1)).toBe(true)
    expect(isWithinEditWindow(0, COMMENT_EDIT_WINDOW_MS)).toBe(false)
  })
})
