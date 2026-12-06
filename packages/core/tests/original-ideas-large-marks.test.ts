import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MARK_PREFS,
  WORST_CASE_MARK_SAMPLES,
  clampMarkScale,
  layoutMarks,
  markContrastOk,
  markContrastRatio,
  minMarkLineHeightPx,
  type MarkFontMetrics,
} from '../src/original-ideas/large-marks'

// AC-08 fixture: metrics of a font that passed the font test, at scale 1.
const METRICS: MarkFontMetrics = { ascentPx: 15, descentPx: 5, markRaisePx: 4, markHeightPx: 6 }

describe('OI-X2 large marks (AC-08)', () => {
  it('the line height grows with the mark scale so nothing clips', () => {
    const atOne = minMarkLineHeightPx(METRICS, 1)
    const atTwo = minMarkLineHeightPx(METRICS, 2)
    expect(atTwo).toBeGreaterThan(atOne)
    const layout = layoutMarks(METRICS, { ...DEFAULT_MARK_PREFS, markScale: 2 })
    expect(layout.clips).toBe(false)
    expect(layout.overlapsLineAbove).toBe(false)
    expect(layout.lineHeightPx).toBe(atTwo)
  })

  it('fixed mode reports clipping instead of shrinking the marks silently', () => {
    const layout = layoutMarks(METRICS, {
      ...DEFAULT_MARK_PREFS,
      markScale: 2,
      lineHeightMode: 'fixed',
      fixedLineHeightPx: minMarkLineHeightPx(METRICS, 1),
    })
    expect(layout.clips).toBe(true)
    expect(layout.overlapsLineAbove).toBe(true)
  })

  it('the scale is clamped to what the font test passed', () => {
    const capability = { fontId: 'test-font', maxSupportedScale: 1.5, testedCases: ['شَّ'] }
    expect(clampMarkScale(capability, 2)).toEqual({ markScale: 1.5, clamped: true })
    expect(clampMarkScale(capability, 1.2)).toEqual({ markScale: 1.2, clamped: false })
  })

  it('mark contrast meets the same ratio as text, the stricter reading', () => {
    expect(markContrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(markContrastOk('#111111', '#ffffff')).toBe(true)
    expect(markContrastOk('#777777', '#888888')).toBe(false)
  })

  it('the preview renders the three worst cases: shadda+vowel, narrow letter, stacked', () => {
    expect(WORST_CASE_MARK_SAMPLES.map((s) => s.id)).toEqual([
      'shadda-plus-vowel',
      'narrow-letter',
      'stacked-marks',
    ])
    for (const sample of WORST_CASE_MARK_SAMPLES) expect(sample.text.length).toBeGreaterThan(0)
  })
})
