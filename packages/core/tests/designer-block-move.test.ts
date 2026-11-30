import { describe, expect, it } from 'vitest'
import { moveBlock, shouldIgnoreKey } from '../src/blocks/move'
import { between, rebalancedPositions } from '../src/blocks/order'

const siblings = rebalancedPositions(5).map((position, index) => ({
  id: `b${index}`,
  position,
}))

describe('moving a block with an arrow key (DSG-11700)', () => {
  it('moves the block one place down', () => {
    const result = moveBlock(siblings, 'b1', 'down')
    expect(result.moved).toBe(true)
    expect(result.index).toBe(2)
    // It lands after b2 and before b3.
    expect(siblings[2].position < result.position!).toBe(true)
    expect(result.position! < siblings[3].position).toBe(true)
  })

  it('moves the block one place up', () => {
    const result = moveBlock(siblings, 'b3', 'up')
    expect(result.index).toBe(2)
    const ordered = siblings
      .map((row) => (row.id === 'b3' ? { ...row, position: result.position! } : row))
      .sort((a, b) => (a.position < b.position ? -1 : 1))
    expect(ordered.map((row) => row.id)).toEqual(['b0', 'b1', 'b3', 'b2', 'b4'])
  })

  it('does nothing at the top going up and at the bottom going down', () => {
    expect(moveBlock(siblings, 'b0', 'up')).toEqual({ moved: false, position: null, index: 0 })
    expect(moveBlock(siblings, 'b4', 'down')).toEqual({ moved: false, position: null, index: 4 })
  })

  it('does nothing for a block that is not in this page', () => {
    expect(moveBlock(siblings, 'gone', 'down').moved).toBe(false)
  })

  it('changes only the moved key, leaving every other block where it was', () => {
    const result = moveBlock(siblings, 'b2', 'down')
    const untouched = siblings.filter((row) => row.id !== 'b2').map((row) => row.position)
    expect(untouched).toEqual(
      ['b0', 'b1', 'b3', 'b4'].map((id) => siblings.find((r) => r.id === id)!.position),
    )
    expect(result.position).not.toBeNull()
    expect(between(siblings[3].position, siblings[4].position)).toBe(result.position)
  })

  it('ignores a held key and a press inside a text field', () => {
    expect(shouldIgnoreKey({ repeat: true, target: { tagName: 'DIV' } })).toBe(true)
    expect(shouldIgnoreKey({ target: { tagName: 'INPUT' } })).toBe(true)
    expect(shouldIgnoreKey({ target: { tagName: 'TEXTAREA' } })).toBe(true)
    expect(shouldIgnoreKey({ target: { tagName: 'DIV', isContentEditable: true } })).toBe(true)
    expect(shouldIgnoreKey({ target: { tagName: 'DIV' } })).toBe(false)
  })
})
