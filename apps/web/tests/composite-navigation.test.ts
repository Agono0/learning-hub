import { describe, expect, it } from 'vitest'
import { compositeKeyIndex, reconcileCompositeIndex } from '../src/lib/composite-navigation'
const rows = [{ id: 'a' }, { id: 'b', disabled: true }, { id: 'c' }]
describe('shared composite navigation boundary', () => {
  it('retains identity after reorder and chooses enabled fallback on removal', () => {
    expect(reconcileCompositeIndex([rows[2]!, rows[0]!], 'a')).toBe(1)
    expect(reconcileCompositeIndex(rows, 'removed', 1)).toBe(2)
    expect(reconcileCompositeIndex([], null)).toBe(-1)
    expect(reconcileCompositeIndex([{ id: 'a', disabled: true }], 'a')).toBe(-1)
  })
  it('skips disabled, wraps, and supports logical Home/End', () => {
    expect(compositeKeyIndex(rows, 0, 'ArrowRight').index).toBe(2)
    expect(compositeKeyIndex(rows, 2, 'ArrowRight').index).toBe(0)
    expect(compositeKeyIndex(rows, 2, 'Home').index).toBe(0)
    expect(compositeKeyIndex(rows, 0, 'End').index).toBe(2)
    expect(compositeKeyIndex(rows, 2, 'ArrowRight', 'horizontal', false, false).index).toBe(2)
  })
  it('mirrors horizontal but not vertical navigation in RTL', () => {
    expect(compositeKeyIndex(rows, 0, 'ArrowLeft', 'horizontal', true).index).toBe(2)
    expect(compositeKeyIndex(rows, 2, 'ArrowRight', 'horizontal', true).index).toBe(0)
    expect(compositeKeyIndex(rows, 0, 'ArrowDown', 'vertical', true).index).toBe(2)
    expect(compositeKeyIndex(rows, 0, 'ArrowRight', 'vertical', true).handled).toBe(false)
    expect(compositeKeyIndex(rows, 0, 'Enter').handled).toBe(false)
  })
  it('never passes an all-disabled/empty list to a looping core transition', () => {
    expect(compositeKeyIndex([], -1, 'Home')).toEqual({ index: -1, handled: false })
    expect(compositeKeyIndex([{ id: 'a', disabled: true }], 0, 'ArrowRight')).toEqual({
      index: -1,
      handled: false,
    })
  })
})
