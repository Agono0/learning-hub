import { describe, expect, it } from 'vitest'
import {
  PINNED_MAX_VH_NARROW,
  bodyBlocks,
  canPin,
  isBlockPinned,
  pinBlock,
  pinnedBlock,
  unpinBlock,
} from '../src/blocks/pinned'
import { textToRuns } from '../src/blocks/text'
import type { Block } from '../src/blocks/tree'

function block(id: string, props: Record<string, unknown> = {}): Block {
  return {
    id,
    pageId: 'page-1',
    parentId: null,
    type: 'paragraph',
    props,
    text: textToRuns(id),
    position: id,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}

const page = () => [block('a'), block('b'), block('c')]

describe('pinned block (DSG-16300)', () => {
  it('pins a block and keeps the order and the text', () => {
    const out = pinBlock(page(), 'b')
    expect(out.map((b) => b.id)).toEqual(['a', 'b', 'c'])
    expect(pinnedBlock(out)?.id).toBe('b')
    expect(out[1].text).toEqual(page()[1].text)
  })

  it('never holds two pins: a second pin replaces the first', () => {
    const out = pinBlock(pinBlock(page(), 'a'), 'c')
    expect(out.filter(isBlockPinned).map((b) => b.id)).toEqual(['c'])
    expect(out[0].props.pinned).toBeUndefined()
  })

  it('never pins a hidden block', () => {
    const blocks = [block('a'), block('h', { hidden: true })]
    expect(canPin(blocks[1])).toBe(false)
    expect(pinnedBlock(pinBlock(blocks, 'h'))).toBeNull()
    expect(isBlockPinned(block('x', { hidden: true, pinned: true }))).toBe(false)
  })

  it('shows the pinned block once, in the strip only', () => {
    const out = pinBlock(page(), 'b')
    expect(bodyBlocks(out).map((b) => b.id)).toEqual(['a', 'c'])
  })

  it('unpins and returns the block to the body in its place', () => {
    const out = unpinBlock(pinBlock(page(), 'b'), 'b')
    expect(pinnedBlock(out)).toBeNull()
    expect(bodyBlocks(out).map((b) => b.id)).toEqual(['a', 'b', 'c'])
  })

  it('does not mutate its input', () => {
    const input = page()
    pinBlock(input, 'a')
    expect(input[0].props.pinned).toBeUndefined()
  })

  it('caps the strip on a narrow screen (DSG-16301.1)', () => {
    expect(PINNED_MAX_VH_NARROW).toBeLessThanOrEqual(30)
  })
})
