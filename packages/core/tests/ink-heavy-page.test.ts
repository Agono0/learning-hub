/**
 * A page too heavy to draw (spec 18/20 IRQ-007).
 *
 * The reader decides from the stroke count it already has, so the rule is a threshold and not a stopwatch:
 * a page past the limit is drawn as a picture, and the answer goes away by itself on a lighter page.
 */
import { describe, expect, it } from 'vitest'
import { HEAVY_PAGE_STROKES, pageIsHeavy } from '../src/ink/heavy-page'

describe('a heavy page', () => {
  it('is a page past the stroke limit, and one at the limit is not', () => {
    expect(pageIsHeavy(HEAVY_PAGE_STROKES)).toBe(false)
    expect(pageIsHeavy(HEAVY_PAGE_STROKES + 1)).toBe(true)
    expect(pageIsHeavy(0)).toBe(false)
  })

  it('treats a nonsense count as a light page rather than as an error', () => {
    expect(pageIsHeavy(Number.NaN)).toBe(false)
    expect(pageIsHeavy(-5)).toBe(false)
  })
})
