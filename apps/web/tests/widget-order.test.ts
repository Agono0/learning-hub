import { describe, expect, it } from 'vitest'
import { mergeWidgetOrder, parseSavedOrder } from '../src/components/dashboard/widget-order'

describe('parseSavedOrder', () => {
  it('returns null for empty, corrupt or non-array input', () => {
    expect(parseSavedOrder(null)).toBeNull()
    expect(parseSavedOrder('{nope')).toBeNull()
    expect(parseSavedOrder('{"a":1}')).toBeNull()
    expect(parseSavedOrder('[]')).toBeNull()
  })
  it('drops non-strings and duplicates', () => {
    expect(parseSavedOrder('["a",3,null,"b","a",""]')).toEqual(['a', 'b'])
  })
})

describe('mergeWidgetOrder', () => {
  const all = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  it('puts saved ids first and appends new widgets', () => {
    expect(mergeWidgetOrder(['c', 'a'], all).map((w) => w.id)).toEqual(['c', 'a', 'b'])
  })
  it('ignores unknown and repeated ids', () => {
    expect(mergeWidgetOrder(['x', 'b', 'b'], all).map((w) => w.id)).toEqual(['b', 'a', 'c'])
  })
})
