import { describe, expect, it } from 'vitest'
import { DIVIDER_WORD_MAX, dividerView, dividerWord } from '../src/blocks/divider'

describe('a divider between two blocks (DSG-15200)', () => {
  it('draws one thin line in the page text colour', () => {
    const view = dividerView({})
    expect(view.thickness).toBe('1px')
    expect(view.style).toBe('solid')
    expect(view.colorSource).toBe('page-text')
    expect(view.notice).toBeNull()
  })

  it('is never a heading and starts no section', () => {
    const view = dividerView({ word: 'Part two' })
    expect(view.headingLevel).toBeNull()
    expect(view.groups).toBe(false)
    expect(view.counted).toBe(false)
  })
})

describe('a divider with a word on it (DSG-15201)', () => {
  it('keeps the word in the middle with the line on both sides', () => {
    const view = dividerView({ word: 'Part two' })
    expect(view.word).toBe('Part two')
    expect(view.wordPlacement).toBe('middle')
  })

  it('draws a plain line when there is no word and leaves no gap', () => {
    expect(dividerView({}).word).toBeNull()
    expect(dividerView({ word: '   ' }).word).toBeNull()
    expect(dividerView({}).gap).toBe(false)
  })

  it('cuts a word past its limit without a message', () => {
    const long = 'x'.repeat(DIVIDER_WORD_MAX + 20)
    expect(dividerWord(long)).toHaveLength(DIVIDER_WORD_MAX)
    expect(dividerView({ word: long }).notice).toBeNull()
  })
})

describe('a divider on a printed page (DSG-15202)', () => {
  it('stays one thin solid line and is never a page break', () => {
    const view = dividerView({ word: 'Part two', surface: 'print' })
    expect(view.thickness).toBe('1px')
    expect(view.style).toBe('solid')
    expect(view.pageBreak).toBe(false)
    expect(view.keepOffSheetEdge).toBe(true)
  })
})

describe('a divider in a narrow window (DSG-15203)', () => {
  it('runs the column and keeps its thickness at every width', () => {
    expect(dividerView({ width: 'narrow' }).width).toBe('narrow')
    expect(dividerView({ width: 'narrow' }).thickness).toBe('1px')
    expect(dividerView({ width: 'wide' }).thickness).toBe('1px')
  })

  it('cuts a word longer than the column instead of wrapping it', () => {
    expect(dividerView({ word: 'x'.repeat(60), width: 'narrow' }).wordOverflow).toBe('clip')
  })
})
