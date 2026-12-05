/**
 * The year strip's scroll geometry (review-heatmap-strip.ts), as pure functions.
 *
 * What is pinned here: each of the three scroll sign conventions opens on the newest column and
 * reports the edge it hides correctly; the fade lands on the physical side the hidden columns are
 * on, in LTR and in RTL; and a strip that fits its box hides nothing. The DOM read that feeds these
 * numbers is in ReviewHeatmap.tsx and is covered by the trace in the PR, not by this file.
 */
import { describe, expect, it } from 'vitest'
import {
  newestScrollLeft,
  stripEdges,
  stripFadeSides,
  stripMask,
  type StripScrollMode,
} from '../src/components/analytics/review-heatmap-strip'

const MAX = 300
const MODES: StripScrollMode[] = ['ltr', 'rtl-negative', 'rtl-positive']

describe('year strip geometry', () => {
  it('opens on the newest column in every scroll convention', () => {
    for (const mode of MODES) {
      const at = newestScrollLeft(mode, MAX)
      const edges = stripEdges(mode, at, MAX)
      expect(edges.hiddenNewer, mode).toBe(false)
      expect(edges.hiddenOlder, mode).toBe(true)
      expect(edges.overflows, mode).toBe(true)
    }
  })

  it('reports the oldest end as open when scrolled to the oldest column', () => {
    expect(stripEdges('ltr', 0, MAX)).toEqual({
      hiddenOlder: false,
      hiddenNewer: true,
      overflows: true,
    })
    expect(stripEdges('rtl-negative', 0, MAX)).toEqual({
      hiddenOlder: false,
      hiddenNewer: true,
      overflows: true,
    })
    expect(stripEdges('rtl-positive', MAX, MAX)).toEqual({
      hiddenOlder: false,
      hiddenNewer: true,
      overflows: true,
    })
  })

  it('hides nothing when the strip fits its box', () => {
    for (const mode of MODES) {
      expect(stripEdges(mode, 0, 0), mode).toEqual({
        hiddenOlder: false,
        hiddenNewer: false,
        overflows: false,
      })
    }
  })

  it('treats a sub-pixel overflow as no overflow', () => {
    expect(stripEdges('ltr', 0, 0.5).overflows).toBe(false)
  })

  it('keeps the middle of the strip hidden on both ends', () => {
    expect(stripEdges('ltr', 150, MAX)).toEqual({
      hiddenOlder: true,
      hiddenNewer: true,
      overflows: true,
    })
  })
})

describe('fade sides', () => {
  it('fades the older end on the left in LTR', () => {
    const edges = stripEdges('ltr', MAX, MAX)
    expect(stripFadeSides(false, edges)).toEqual({ left: true, right: false })
  })

  it('fades the older end on the right in RTL', () => {
    const edges = stripEdges('rtl-negative', -MAX, MAX)
    expect(stripFadeSides(true, edges)).toEqual({ left: false, right: true })
  })

  it('fades the newer end on the left in RTL when scrolled back to the oldest column', () => {
    const edges = stripEdges('rtl-negative', 0, MAX)
    expect(stripFadeSides(true, edges)).toEqual({ left: true, right: false })
  })
})

describe('stripMask', () => {
  it('is undefined when neither side hides columns', () => {
    expect(stripMask({ left: false, right: false })).toBeUndefined()
  })

  it('fades one side with a gradient that starts transparent on that side', () => {
    expect(stripMask({ left: true, right: false })).toBe(
      'linear-gradient(to right, transparent, #000 24px)',
    )
    expect(stripMask({ left: false, right: true })).toBe(
      'linear-gradient(to right, #000 calc(100% - 24px), transparent)',
    )
  })

  it('fades both sides when both hide columns', () => {
    expect(stripMask({ left: true, right: true })).toBe(
      'linear-gradient(to right, transparent, #000 24px, #000 calc(100% - 24px), transparent)',
    )
  })
})
