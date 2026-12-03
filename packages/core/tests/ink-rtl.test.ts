import { describe, expect, it } from 'vitest'
import {
  cornellColumns,
  displayOrder,
  exportDirection,
  pageLayout,
  strokesForDirection,
  toolbarDirection,
} from '../src/reading/ink-rtl'

const MARGINS = { inner: 40, outer: 20, top: 30, bottom: 30 }

describe('page geometry (VRT-006 rules 1 and 2)', () => {
  it('binds on the right and moves the inner margin with it', () => {
    const layout = pageLayout('rtl', MARGINS)
    expect(layout.binding).toBe('right')
    expect(layout.margins.right).toBe(MARGINS.inner)
    expect(layout.margins.left).toBe(MARGINS.outer)
    expect(layout.folioSide).toBe('left')
  })

  it('keeps a left to right page as it was', () => {
    const layout = pageLayout('ltr', MARGINS)
    expect(layout.binding).toBe('left')
    expect(layout.margins.left).toBe(MARGINS.inner)
    expect(layout.folioSide).toBe('right')
  })

  it('mirrors the Cornell cue column and keeps the widths equal to the page', () => {
    const rtl = cornellColumns('rtl', 800)
    const ltr = cornellColumns('ltr', 800)
    expect(rtl.cue.side).toBe('right')
    expect(ltr.cue.side).toBe('left')
    expect(rtl.cue.width + rtl.notes.width).toBe(800)
    expect(rtl.cue.width).toBe(ltr.cue.width)
  })
})

describe('page order (VRT-006 rule 3)', () => {
  it('opens page one on the right in a right to left notebook', () => {
    expect(displayOrder('rtl', 4)).toEqual([4, 3, 2, 1])
    expect(displayOrder('ltr', 4)).toEqual([1, 2, 3, 4])
    expect(displayOrder('rtl', 0)).toEqual([])
  })
})

describe('ink is never mirrored (VRT-006 rule 4)', () => {
  const strokes = [
    {
      points: [
        { x: 10, y: 20 },
        { x: 30, y: 40 },
      ],
      color: 'ink',
    },
    { points: [{ x: 5, y: 6 }], color: 'ink' },
  ]

  it('returns every point exactly where it was drawn', () => {
    expect(strokesForDirection('rtl', strokes)).toEqual(strokes)
    expect(strokesForDirection('rtl', strokes)[0]!.points[0]).toEqual({ x: 10, y: 20 })
  })
})

describe('direction survives export and does not follow the page (VRT-006 rules 5 and 6)', () => {
  it('exports the page direction', () => {
    expect(exportDirection('rtl')).toEqual({ pageDirection: 'rtl' })
  })

  it('takes the toolbar direction from the interface language', () => {
    expect(toolbarDirection('ar-EG')).toBe('rtl')
    expect(toolbarDirection('en-US')).toBe('ltr')
    expect(toolbarDirection('ar')).toBe('rtl')
  })
})
