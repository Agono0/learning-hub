import { describe, expect, it } from 'vitest'
import {
  clampPage,
  pageCounter,
  firstPageSide,
  pageLabel,
  readingOrder,
  singlePageSide,
  spreadAt,
  turnFrom,
  type FixedPage,
} from '../src/reading/reader-fixed'

const pages: FixedPage[] = [0, 1, 2, 3, 4].map((index) => ({ index, href: `p${index}.xhtml` }))

describe('firstPageSide', () => {
  it('starts the reader on the right in a right-to-left book and on the left in a left-to-right one', () => {
    expect(firstPageSide('rtl')).toBe('right')
    expect(firstPageSide('ltr')).toBe('left')
  })
})

describe('singlePageSide', () => {
  it('alternates sides and keeps the direction first', () => {
    expect(singlePageSide('rtl', 0)).toBe('right')
    expect(singlePageSide('rtl', 1)).toBe('left')
    expect(singlePageSide('ltr', 0)).toBe('left')
    expect(singlePageSide('ltr', 1)).toBe('right')
  })
})

describe('spreadAt', () => {
  it('gives the pair a page belongs to, in reading order', () => {
    const spread = spreadAt(pages, 2, 'rtl')
    expect(spread.pages.map((p) => p.index)).toEqual([2, 3])
    expect(spread.firstSide).toBe('right')
  })

  it('puts the first page of the spread on the right in RTL and the left in LTR', () => {
    expect(spreadAt(pages, 0, 'rtl').firstSide).toBe('right')
    expect(spreadAt(pages, 0, 'ltr').firstSide).toBe('left')
  })

  it('handles a last spread with one page left', () => {
    expect(spreadAt(pages, 4, 'rtl').pages.map((p) => p.index)).toEqual([4])
  })

  it('handles a single page per spread', () => {
    expect(spreadAt(pages, 3, 'rtl', 1).pages.map((p) => p.index)).toEqual([3])
  })

  it('returns an empty spread for a book with no pages', () => {
    expect(spreadAt([], 0, 'rtl').pages).toEqual([])
  })
})

describe('turnFrom', () => {
  it('moves forward and back in reading order, whatever the direction', () => {
    expect(turnFrom(5, 0, 'next')).toBe(1)
    expect(turnFrom(5, 1, 'prev')).toBe(0)
    expect(turnFrom(5, 0, 'next', 2)).toBe(2)
  })

  it('stops at both ends instead of wrapping', () => {
    expect(turnFrom(5, 0, 'prev')).toBeNull()
    expect(turnFrom(5, 4, 'next')).toBeNull()
    expect(turnFrom(0, 0, 'next')).toBeNull()
  })
})

describe('readingOrder', () => {
  it('sorts by index so a shuffled spine still reads in order', () => {
    const shuffled = [pages[2]!, pages[0]!, pages[1]!]
    expect(readingOrder(shuffled).map((p) => p.index)).toEqual([0, 1, 2])
  })
})

describe('labels', () => {
  it('clamps a page into the book', () => {
    expect(clampPage(-3, 5)).toBe(0)
    expect(clampPage(99, 5)).toBe(4)
    expect(clampPage(1, 0)).toBe(0)
  })

  it('numbers pages from one', () => {
    expect(pageLabel(0, 5)).toBe('1 / 5')
    expect(pageLabel(4, 5)).toBe('5 / 5')
  })

  it('hands the counter its own direction, so an RTL block cannot lay it out as 5 / 1', () => {
    expect(pageCounter(0, 5)).toEqual({ text: '1 / 5', dir: 'ltr' })
    expect(pageCounter(4, 5).dir).toBe('ltr')
  })
})
