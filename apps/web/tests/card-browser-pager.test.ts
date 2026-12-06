import { expect, it } from 'vitest'
import { nextOffset, previousOffset } from '../src/components/cards/pager'

it('Next then Previous returns to the same window at any served page size', () => {
  for (const served of [10, 50, 25]) {
    expect(previousOffset(nextOffset(0, served), served)).toBe(0)
    expect(previousOffset(nextOffset(served, served), served)).toBe(served)
  }
  expect(previousOffset(5, 10)).toBe(0)
})
