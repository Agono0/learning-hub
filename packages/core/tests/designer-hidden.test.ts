import { describe, expect, it } from 'vitest'
import {
  blockPlace,
  hiddenFirstLine,
  hiddenList,
  hideBlock,
  isBlockHidden,
  pageOrder,
  showBlock,
  visibleBlocks,
} from '../src/blocks/hidden'
import { textToRuns } from '../src/blocks/text'
import type { Block } from '../src/blocks/tree'

function block(id: string, text: string, hidden = false): Block {
  return {
    id,
    pageId: 'page-1',
    parentId: null,
    type: 'paragraph',
    props: hidden ? { hidden: true } : {},
    text: textToRuns(text),
    position: id,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}

const page = () => [block('a', 'First part'), block('b', 'Second part\nmore'), block('c', 'Third')]

describe('a block the person hides (DSG-14100)', () => {
  it('keeps the block and its place in the order', () => {
    const blocks = page()
    const hidden = blocks.map((item) => (item.id === 'b' ? hideBlock(item) : item))
    expect(hidden).toHaveLength(3)
    expect(pageOrder(hidden)).toEqual(['a', 'b', 'c'])
    expect(isBlockHidden(hidden[1])).toBe(true)
  })

  it('takes no room, so the block after it moves up', () => {
    const blocks = page().map((item) => (item.id === 'b' ? hideBlock(item) : item))
    expect(visibleBlocks(blocks).map((item) => item.id)).toEqual(['a', 'c'])
  })

  it('keeps the block own text and kind', () => {
    const blocks = page()
    const hidden = hideBlock(blocks[1])
    expect(hidden.type).toBe('paragraph')
    expect(hidden.text).toEqual(blocks[1].text)
    expect(hidden.position).toBe(blocks[1].position)
  })

  it('never hides a block on its own, and an empty block is not hidden', () => {
    expect(isBlockHidden(block('a', ''))).toBe(false)
    expect(visibleBlocks([block('a', '')])).toHaveLength(1)
  })
})

describe('a hidden block the person wants back (DSG-14101)', () => {
  it('offers one control only when something is hidden', () => {
    expect(hiddenList(page())).toBeNull()
    const blocks = page().map((item) => (item.id === 'b' ? hideBlock(item) : item))
    const list = hiddenList(blocks)
    expect(list?.count).toBe(1)
    expect(list?.items.map((item) => item.id)).toEqual(['b'])
  })

  it('lists only the first line of a hidden block', () => {
    const blocks = page().map((item) => (item.id === 'b' ? hideBlock(item) : item))
    expect(hiddenList(blocks)?.items[0].firstLine).toBe('Second part')
    expect(hiddenFirstLine(blocks[1])).not.toContain('more')
  })

  it('brings a block back where it stood', () => {
    const blocks = page()
    const hidden = blocks.map((item) => (item.id === 'b' ? hideBlock(item) : item))
    const restored = hidden.map((item) => (item.id === 'b' ? showBlock(item) : item))
    expect(blockPlace(restored, 'b')).toBe(1)
    expect(pageOrder(restored)).toEqual(['a', 'b', 'c'])
    expect(visibleBlocks(restored)).toHaveLength(3)
  })
})
