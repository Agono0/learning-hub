import { describe, expect, it } from 'vitest'
import {
  FIT_VIEW,
  PAGE_MAX_ZOOM,
  clampScale,
  panBy,
  pinchScale,
  prefetchPages,
  swipeDirection,
  swipeTurnsPage,
  toggleZoom,
  zoomAt,
} from '../src/reading/reader-zoom'

const page = { width: 400, height: 600 }
const view = { width: 400, height: 600 }

describe('scale', () => {
  it('clamps to the range and survives junk', () => {
    expect(clampScale(0.2)).toBe(1)
    expect(clampScale(99)).toBe(PAGE_MAX_ZOOM)
    expect(clampScale(Number.NaN)).toBe(1)
    expect(clampScale(2.5)).toBe(2.5)
  })
  it('scales a pinch by the finger distance ratio', () => {
    expect(pinchScale(1, 100, 200)).toBe(2)
    expect(pinchScale(2, 100, 400)).toBe(PAGE_MAX_ZOOM)
    expect(pinchScale(2, 0, 50)).toBe(2)
  })
})

// The offset rule is exercised through the two things a finger does with it, pan and pinch, because the clamp itself
// is not a surface: a fitted page cannot be dragged, a zoomed one stops at its edge, and an axis the page does not fill
// stays centred.
describe('offset', () => {
  it('cannot move a fitted page', () => {
    const dragged = panBy({ scale: 1, offset: { x: 0, y: 0 } }, { x: 50, y: -50 }, page, view)
    expect(dragged).toEqual({ scale: 1, offset: { x: 0, y: 0 } })
  })
  it('keeps a zoomed page covering the viewport', () => {
    const dragged = panBy({ scale: 2, offset: { x: 0, y: 0 } }, { x: 999, y: -999 }, page, view)
    expect(dragged.offset).toEqual({ x: 200, y: -300 })
  })
  it('centres an axis where the page is smaller than the viewport', () => {
    const dragged = panBy(
      { scale: 1.5, offset: { x: 0, y: 0 } },
      { x: 40, y: 40 },
      { width: 100, height: 600 },
      view,
    )
    expect(dragged.offset).toEqual({ x: 0, y: 40 })
  })
})

describe('zoomAt', () => {
  it('keeps the focal page point fixed', () => {
    const z = zoomAt(FIT_VIEW, 2, { x: 100, y: 0 }, page, view)
    expect(z.scale).toBe(2)
    expect(z.offset).toEqual({ x: -100, y: 0 })
    // page point under the focal before: (100 - 0) / 1; after: (100 - -100) / 2
    expect((100 - z.offset.x) / z.scale).toBe(100)
  })
  it('returns to the fitted view at scale 1', () => {
    const z = zoomAt(FIT_VIEW, 3, { x: 10, y: 10 }, page, view)
    expect(zoomAt(z, 1, { x: 0, y: 0 }, page, view)).toEqual(FIT_VIEW)
  })
  it('clamps an edge focal point inside the page', () => {
    const z = zoomAt(FIT_VIEW, 2, { x: -200, y: -300 }, page, view)
    expect(z.offset).toEqual({ x: 200, y: 300 })
  })
})

describe('double tap and pan', () => {
  it('zooms in, then back out', () => {
    const z = toggleZoom(FIT_VIEW, { x: 0, y: 0 }, page, view)
    expect(z.scale).toBe(2)
    expect(toggleZoom(z, { x: 0, y: 0 }, page, view)).toEqual(FIT_VIEW)
  })
  it('ignores pan when fitted and clamps when zoomed', () => {
    expect(panBy(FIT_VIEW, { x: 30, y: 30 }, page, view)).toBe(FIT_VIEW)
    const z = zoomAt(FIT_VIEW, 2, { x: 0, y: 0 }, page, view)
    expect(panBy(z, { x: 500, y: 0 }, page, view).offset.x).toBe(200)
    expect(panBy(z, { x: Number.NaN, y: 10 }, page, view).offset).toEqual({ x: 0, y: 10 })
  })
})

describe('swipes', () => {
  it('always turns when fitted', () => {
    expect(swipeTurnsPage(FIT_VIEW, 40, page, view)).toBe(true)
    expect(swipeTurnsPage(FIT_VIEW, -40, page, view)).toBe(true)
  })
  it('pans instead of turning until the page is at the edge', () => {
    const z = zoomAt(FIT_VIEW, 2, { x: 0, y: 0 }, page, view)
    expect(swipeTurnsPage(z, 40, page, view)).toBe(false)
    expect(swipeTurnsPage({ ...z, offset: { x: 200, y: 0 } }, 40, page, view)).toBe(true)
    expect(swipeTurnsPage({ ...z, offset: { x: 200, y: 0 } }, -40, page, view)).toBe(false)
    expect(swipeTurnsPage({ ...z, offset: { x: -200, y: 0 } }, -40, page, view)).toBe(true)
  })
  it('mirrors which swipe is next, not what a swipe is', () => {
    expect(swipeDirection('rtl', 30)).toBe('next')
    expect(swipeDirection('rtl', -30)).toBe('previous')
    expect(swipeDirection('ltr', -30)).toBe('next')
    expect(swipeDirection('ltr', 30)).toBe('previous')
    expect(swipeDirection('ltr', 0)).toBeNull()
  })
})

describe('prefetch', () => {
  it('puts the next page first, then the previous', () => {
    expect(prefetchPages(5, 20)).toEqual([6, 7, 4])
  })
  it('stays inside the book', () => {
    expect(prefetchPages(0, 3)).toEqual([1, 2])
    expect(prefetchPages(2, 3)).toEqual([1])
    expect(prefetchPages(0, 0)).toEqual([])
    expect(prefetchPages(99, 4)).toEqual([2])
  })
})
