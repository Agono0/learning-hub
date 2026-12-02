import { describe, expect, it } from 'vitest'
import {
  anchorFromSelection,
  copySelection,
  handleSides,
  sameAnchor,
  selectionSegments,
} from '../src/reading/rtl-selection'

const MIXED = 'الفصل chapter من الكتاب'

describe('selection handles (VRT-002 rules 1 and 5)', () => {
  it('puts the start handle on the right of a right to left selection', () => {
    const start = MIXED.indexOf('الفصل')
    const sides = handleSides(MIXED, start, start + 5)
    expect(sides.startSide).toBe('right')
    expect(sides.endSide).toBe('left')
  })

  it('puts the start handle on the left of a left to right selection', () => {
    const start = MIXED.indexOf('chapter')
    expect(handleSides(MIXED, start, start + 7).startSide).toBe('left')
  })
})

describe('highlight shapes (VRT-002 rules 2 and 5)', () => {
  it('splits a highlight at a direction change instead of drawing one rectangle over both', () => {
    const segments = selectionSegments(MIXED, 0, MIXED.length)
    expect(segments.length).toBeGreaterThan(1)
    expect(segments.map((segment) => segment.direction)).toContain('rtl')
    expect(segments.map((segment) => segment.direction)).toContain('ltr')
    for (const segment of segments)
      expect(MIXED.slice(segment.start, segment.end).trim()).not.toBe('')
  })

  it('splits at a line wrap inside one direction run', () => {
    const start = MIXED.indexOf('الفصل')
    const wrap = start + 2
    const segments = selectionSegments(MIXED, start, start + 5, [wrap])
    expect(segments).toHaveLength(2)
    expect(segments[0]!.end).toBe(wrap)
    expect(segments[1]!.start).toBe(wrap)
  })

  it('returns no segment for an empty selection', () => {
    expect(selectionSegments(MIXED, 4, 4)).toEqual([])
  })
})

describe('copy (VRT-002 rule 3)', () => {
  it('returns logical text whichever way the selection was dragged', () => {
    const start = MIXED.indexOf('chapter')
    const end = start + 7
    expect(copySelection(MIXED, end, start)).toBe('chapter')
    expect(copySelection(MIXED, end, start)).toBe(copySelection(MIXED, start, end))
  })
})

describe('anchors (VRT-002 rule 4)', () => {
  it('stores the same offsets for a selection and its reverse', () => {
    const forward = anchorFromSelection(2, 9)
    const backward = anchorFromSelection(9, 2)
    expect(sameAnchor(forward, backward)).toBe(true)
    expect(forward).toEqual({ start: 2, end: 9 })
  })
})
