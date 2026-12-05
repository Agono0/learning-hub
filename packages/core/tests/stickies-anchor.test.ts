/** Sticky anchoring, orphan mark and moves (COL-1011). */
import { describe, expect, it } from 'vitest'
import { anchor, lastWriterPosition, moveTo, onBlockDeleted, onBlockMoved } from '../src/stickies/anchor'
import type { Sticky } from '../src/stickies/model'

const sticky: Sticky = { id: 's1', pageId: 'p1', blockId: 'b1', offset: 3, colorIndex: 2, authorId: 'u1', text: 'x' }

describe('COL 1011 sticky position and move', () => {
  it('a sticky moves with its block (the anchor is the block id, not pixels)', () => {
    const a = anchor(sticky, 10)
    expect(onBlockMoved(a).blockId).toBe('b1')
    expect(onBlockMoved(a).atPageTop).toBe(false)
  })

  it('a deleted block sends the sticky to the page top with an orphan mark', () => {
    const orphaned = onBlockDeleted(anchor(sticky, 10), 'b1')
    expect(orphaned.orphan).toBe(true)
    expect(orphaned.atPageTop).toBe(true)
  })

  it('deleting another block leaves the sticky alone', () => {
    const a = anchor(sticky, 10)
    expect(onBlockDeleted(a, 'other')).toEqual(a)
  })

  it('dragging to another block re-anchors it and clears the orphan mark', () => {
    const orphaned = onBlockDeleted(anchor(sticky, 10), 'b1')
    const moved = moveTo(orphaned, 'b2', 5, 20)
    expect(moved.blockId).toBe('b2')
    expect(moved.orphan).toBe(false)
  })

  it('two members moving one sticky: the later write wins', () => {
    const early = moveTo(anchor(sticky, 10), 'b2', 1, 20)
    const late = moveTo(anchor(sticky, 10), 'b3', 2, 30)
    expect(lastWriterPosition(early, late).blockId).toBe('b3')
    expect(lastWriterPosition(late, early).blockId).toBe('b3')
  })
})
