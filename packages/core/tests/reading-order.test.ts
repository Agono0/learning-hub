/** Reading order for scanned and multi-column pages (spec 18/07 RAX-003). */
import { describe, expect, it } from 'vitest'
import {
  anchorAfterReorder,
  applyOrderMove,
  applyOrderMoves,
  defaultReadingOrder,
  orderedText,
  type TextBlock,
  needsOrderEditor,
} from '../src/reading/reading-order'

const block = (id: string, x: number, y: number, text = id): TextBlock => ({
  id,
  text,
  x,
  y,
  w: 0.4,
  h: 0.1,
})

describe('the default order', () => {
  it('reads a single column from the top', () => {
    const blocks = [block('c', 0.1, 0.4), block('a', 0.1, 0.1), block('b', 0.1, 0.25)]
    expect(defaultReadingOrder(blocks)).toEqual(['a', 'b', 'c'])
  })

  it('reads a two-column page row by row', () => {
    const blocks = [
      block('left-top', 0.05, 0.1),
      block('right-top', 0.55, 0.1),
      block('left-bottom', 0.05, 0.5),
      block('right-bottom', 0.55, 0.5),
    ]
    expect(defaultReadingOrder(blocks)).toEqual([
      'left-top',
      'right-top',
      'left-bottom',
      'right-bottom',
    ])
  })

  it('keeps a block that starts slightly lower in the same row', () => {
    const blocks = [block('right', 0.55, 0.105), block('left', 0.05, 0.1)]
    expect(defaultReadingOrder(blocks)).toEqual(['left', 'right'])
  })
})

describe('corrections', () => {
  const order = ['a', 'b', 'c']

  it('moves a block to the start or the end', () => {
    expect(applyOrderMove(order, { id: 'c', to: 'start' })).toEqual(['c', 'a', 'b'])
    expect(applyOrderMove(order, { id: 'a', to: 'end' })).toEqual(['b', 'c', 'a'])
  })

  it('moves a block before or after another', () => {
    expect(applyOrderMove(order, { id: 'c', before: 'a' })).toEqual(['c', 'a', 'b'])
    expect(applyOrderMove(order, { id: 'a', after: 'b' })).toEqual(['b', 'a', 'c'])
  })

  it('ignores a correction for an id that is gone', () => {
    expect(applyOrderMove(order, { id: 'z', to: 'start' })).toEqual(order)
    expect(applyOrderMove(order, { id: 'a', before: 'z' })).toEqual(order)
  })

  it('applies several corrections in order', () => {
    expect(
      applyOrderMoves(order, [
        { id: 'c', to: 'start' },
        { id: 'a', after: 'b' },
      ]),
    ).toEqual(['c', 'b', 'a'])
  })
})

describe('what follows a correction', () => {
  const blocks = [
    block('a', 0.1, 0.1, ' first '),
    block('b', 0.1, 0.3, 'second'),
    block('c', 0.1, 0.5, ''),
  ]

  it('reads the text in the corrected order and skips empty blocks', () => {
    expect(orderedText(blocks, ['c', 'b', 'a'])).toEqual(['second', 'first'])
  })

  it('keeps an anchor on its block at its new index', () => {
    expect(anchorAfterReorder(['c', 'b', 'a'], { blockId: 'a' })).toEqual({
      blockId: 'a',
      index: 2,
    })
    expect(anchorAfterReorder(['c'], { blockId: 'a' })).toBeNull()
  })
})

describe('when the order editor is offered', () => {
  const box = (id: string, x: number, y: number, w = 0.4, h = 0.1) => ({ id, text: id, x, y, w, h })

  it('is offered for two columns', () => {
    expect(needsOrderEditor([box('a', 0.05, 0.1), box('b', 0.55, 0.1), box('c', 0.05, 0.3)])).toBe(
      true,
    )
  })

  it('is not offered for a single column', () => {
    expect(needsOrderEditor([box('a', 0.05, 0.1), box('b', 0.05, 0.3), box('c', 0.05, 0.5)])).toBe(
      false,
    )
  })

  it('is not offered for a page with nothing to order', () => {
    expect(needsOrderEditor([])).toBe(false)
    expect(needsOrderEditor([box('a', 0.05, 0.1)])).toBe(false)
  })

  it('is offered for a scanned page whatever its geometry', () => {
    expect(needsOrderEditor([box('a', 0.05, 0.1)], { scanned: true })).toBe(true)
  })
})
