import { describe, expect, it } from 'vitest'
import { EMPTY_LIST_STATE, applyListKey, typeAhead, type ListState } from '../src/keyfirst/lists'

const ids = ['a', 'b', 'c', 'd', 'e']

function at(cursor: number): ListState {
  return { cursor, selected: [], anchor: cursor }
}

describe('list navigation and selection', () => {
  it('moves with the arrows and stops at the ends', () => {
    expect(applyListKey(at(0), 'ArrowDown', ids).state.cursor).toBe(1)
    expect(applyListKey(at(0), 'ArrowUp', ids).state.cursor).toBe(0)
    expect(applyListKey(at(4), 'ArrowDown', ids).state.cursor).toBe(4)
  })

  it('jumps to the first and last row', () => {
    expect(applyListKey(at(2), 'Home', ids).state.cursor).toBe(0)
    expect(applyListKey(at(2), 'End', ids).state.cursor).toBe(4)
  })

  it('toggles one row with space and announces the count', () => {
    const first = applyListKey(at(1), 'Space', ids)
    expect(first.state.selected).toEqual(['b'])
    expect(first.count).toBe(1)
    expect(first.announceKey).toBe('klm.list.selected')
    const second = applyListKey(first.state, 'Space', ids)
    expect(second.state.selected).toEqual([])
  })

  it('extends a range with shift and keeps the anchor', () => {
    const first = applyListKey(at(1), 'Shift+ArrowDown', ids)
    expect(first.state.selected).toEqual(['b', 'c'])
    const second = applyListKey(first.state, 'Shift+ArrowDown', ids)
    expect(second.state.selected).toEqual(['b', 'c', 'd'])
    expect(second.count).toBe(3)
  })

  it('selects all and clears on escape', () => {
    const all = applyListKey(at(0), 'Mod+A', ids)
    expect(all.state.selected).toEqual(ids)
    expect(all.announceKey).toBe('klm.list.allSelected')
    const cleared = applyListKey(all.state, 'Escape', ids)
    expect(cleared.state.selected).toEqual([])
    expect(cleared.count).toBe(0)
  })

  it('says when the bulk menu has nothing to act on', () => {
    expect(applyListKey(EMPTY_LIST_STATE, 'BulkMenu', ids).announceKey).toBe(
      'klm.list.bulkMenuEmpty',
    )
    const one = applyListKey(at(0), 'Space', ids)
    expect(applyListKey(one.state, 'BulkMenu', ids).announceKey).toBe('klm.list.bulkMenu')
  })

  it('type ahead finds the next row by prefix and wraps', () => {
    const rows = [
      { id: 'a', text: 'Alpha' },
      { id: 'b', text: 'Beta' },
      { id: 'c', text: 'Bravo' },
    ]
    expect(typeAhead(rows, 'b')).toBe(1)
    expect(typeAhead(rows, 'br')).toBe(2)
    expect(typeAhead(rows, 'b', 2)).toBe(2)
    expect(typeAhead(rows, 'al', 2)).toBe(0)
    expect(typeAhead(rows, 'z')).toBe(-1)
    expect(typeAhead(rows, '  ')).toBe(-1)
  })
})
