import { describe, expect, it } from 'vitest'
import {
  SPREAD_MIN_WIDTH,
  currentPageInSpread,
  pagesInSpread,
  pairPages,
  spreadMode,
  spreadZoom,
  toggleSpread,
} from '../src/reading/spread'

describe('dual page layout (BMK-007)', () => {
  it('shows a spread at the width limit and a single page below it', () => {
    expect(spreadMode(SPREAD_MIN_WIDTH)).toBe('spread')
    expect(spreadMode(SPREAD_MIN_WIDTH - 1)).toBe('single')
  })

  it('pairs pages beside each other, and the cover offset moves the pairing', () => {
    expect(pairPages(1)).toEqual({ left: 1, right: 2 })
    expect(pairPages(2)).toEqual({ left: 1, right: 2 })
    expect(pairPages(3)).toEqual({ left: 3, right: 4 })
    expect(pairPages(1, { coverOffset: true })).toEqual({ left: null, right: 1 })
    expect(pairPages(2, { coverOffset: true })).toEqual({ left: 2, right: 3 })
    expect(pairPages(3, { coverOffset: true })).toEqual({ left: 2, right: 3 })
  })

  it('a right-to-left document shows its first page on the right', () => {
    expect(pairPages(1, { rtl: true })).toEqual({ left: 2, right: 1 })
    expect(pairPages(1, { rtl: true, coverOffset: true })).toEqual({ left: 1, right: null })
  })

  it('annotations can be made on either page of the spread', () => {
    expect(pagesInSpread(pairPages(4))).toEqual([3, 4])
    expect(pagesInSpread({ left: null, right: 1 })).toEqual([1])
    expect(currentPageInSpread(4, pairPages(4))).toBe(4)
    expect(currentPageInSpread(9, pairPages(4))).toBe(3)
  })

  it('one tap returns to a single page, and zoom applies to the whole spread', () => {
    expect(toggleSpread('spread')).toBe('single')
    expect(toggleSpread('single')).toBe('spread')
    expect(spreadZoom(1.5)).toBe(1.5)
    expect(spreadZoom(9)).toBe(4)
    expect(spreadZoom(0.1)).toBe(0.5)
    expect(spreadZoom(Number.NaN)).toBe(1)
  })
})
