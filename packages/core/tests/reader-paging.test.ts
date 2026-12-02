import { describe, expect, it } from 'vitest'
import { buildBook } from '../src/reading/reader-book'
import {
  SWIPE_MIN_PX,
  nextStop,
  previousStop,
  progressPercent,
  previousStop as prevStop,
  swipeTurn,
  turnEdge,
  turnForKey,
} from '../src/reading/reader-paging'

const book = buildBook({
  title: 'Book',
  chapters: [
    { id: 'a', title: 'One', content: 'aaaa' },
    { id: 'b', title: 'Two', content: 'bbbb' },
    { id: 'c', title: 'Three', content: 'cccc' },
  ],
})

describe('turnEdge', () => {
  it('puts the forward control on the right in a left-to-right book', () => {
    expect(turnEdge('ltr', 'next')).toBe('right')
    expect(turnEdge('ltr', 'prev')).toBe('left')
  })

  it('mirrors both controls in a right-to-left book', () => {
    expect(turnEdge('rtl', 'next')).toBe('left')
    expect(turnEdge('rtl', 'prev')).toBe('right')
  })
})

describe('turnForKey', () => {
  it('sends the arrow that points at the next page to the next page', () => {
    expect(turnForKey('ltr', 'ArrowRight')).toBe('next')
    expect(turnForKey('rtl', 'ArrowLeft')).toBe('next')
  })

  it('mirrors the back arrow too', () => {
    expect(turnForKey('ltr', 'ArrowLeft')).toBe('prev')
    expect(turnForKey('rtl', 'ArrowRight')).toBe('prev')
  })

  it('keeps Page Down and Page Up the same in both directions', () => {
    expect(turnForKey('rtl', 'PageDown')).toBe('next')
    expect(turnForKey('ltr', 'PageDown')).toBe('next')
    expect(turnForKey('rtl', 'PageUp')).toBe('prev')
    expect(turnForKey('ltr', 'PageUp')).toBe('prev')
  })

  it('ignores a key that is not a page turn', () => {
    expect(turnForKey('ltr', 'Enter' as never)).toBeNull()
  })
})

describe('swipeTurn', () => {
  it('turns a right-to-left book forward on a rightward drag, the way the paper moves', () => {
    expect(swipeTurn('rtl', SWIPE_MIN_PX + 10)).toBe('next')
    expect(swipeTurn('rtl', -(SWIPE_MIN_PX + 10))).toBe('prev')
  })

  it('turns a left-to-right book forward on a leftward drag', () => {
    expect(swipeTurn('ltr', -(SWIPE_MIN_PX + 10))).toBe('next')
    expect(swipeTurn('ltr', SWIPE_MIN_PX + 10)).toBe('prev')
  })

  it('does not turn a page on a short drag', () => {
    expect(swipeTurn('rtl', SWIPE_MIN_PX - 1)).toBeNull()
    expect(swipeTurn('ltr', -10)).toBeNull()
  })

  it('ignores a drag it cannot measure', () => {
    expect(swipeTurn('rtl', Number.NaN)).toBeNull()
  })
})

describe('progressPercent', () => {
  it('is zero at the start and a hundred at the end', () => {
    expect(progressPercent(book, 0, 0)).toBe(0)
    expect(progressPercent(book, 2, 4)).toBe(100)
  })

  it('counts characters, not chapters', () => {
    expect(progressPercent(book, 1, 2)).toBeCloseTo(50, 1)
  })

  it('never reports past the end when an offset is stale', () => {
    expect(progressPercent(book, 0, 9999)).toBeCloseTo(33.3, 1)
  })

  it('reports zero for a book with no text', () => {
    expect(progressPercent(buildBook({ title: 'E', chapters: [] }), 0, 0)).toBe(0)
  })
})

describe('chapter stops', () => {
  it('lands on the start of the next chapter when a page turn passes the end of this one', () => {
    expect(nextStop(book, 0, 4)).toEqual({ ordinal: 1, charOffset: 0 })
  })

  it('stays inside the chapter when there is text left', () => {
    expect(nextStop(book, 0, 1)).toEqual({ ordinal: 0, charOffset: 4 })
  })

  it('stops at the end of the book', () => {
    expect(nextStop(book, 2, 4)).toBeNull()
  })

  it('goes back to the top of the page, then to the previous chapter', () => {
    expect(previousStop(book, 1, 3)).toEqual({ ordinal: 1, charOffset: 0 })
    expect(prevStop(book, 1, 0)).toEqual({ ordinal: 0, charOffset: 0 })
    expect(prevStop(book, 0, 0)).toBeNull()
  })
})
