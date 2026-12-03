/**
 * Caret-anchored editor menus on a phone. The on-screen keyboard shrinks the
 * visual viewport, not the layout viewport, so a menu measured against
 * `window.innerHeight` is placed where the keyboard covers it. These tests pin
 * the mapping from a caret rectangle to the visible box, and the placement that
 * results from it.
 */
import { describe, expect, it } from 'vitest'
import { placeMenu } from '@learning-hub/core/blocks/slash'
import {
  readVisibleViewport,
  toVisibleAnchor,
} from '../src/components/pages/editor/menus/visible-viewport'

/** A window-shaped stub: only the fields the helper reads. */
function fakeWindow(
  inner: { width: number; height: number },
  vv?: { width: number; height: number; offsetLeft?: number; offsetTop?: number },
) {
  return {
    innerWidth: inner.width,
    innerHeight: inner.height,
    visualViewport: vv
      ? {
          width: vv.width,
          height: vv.height,
          offsetLeft: vv.offsetLeft ?? 0,
          offsetTop: vv.offsetTop ?? 0,
        }
      : null,
  } as unknown as Window
}

describe('readVisibleViewport', () => {
  it('falls back to the layout viewport when the browser has no visual viewport', () => {
    expect(readVisibleViewport(fakeWindow({ width: 390, height: 844 }))).toEqual({
      width: 390,
      height: 844,
      offsetLeft: 0,
      offsetTop: 0,
    })
  })

  it('reports the shrunken box the keyboard leaves behind', () => {
    const box = readVisibleViewport(
      fakeWindow({ width: 390, height: 844 }, { width: 390, height: 402 }),
    )
    expect(box.height).toBe(402)
    expect(box.width).toBe(390)
  })
})

describe('toVisibleAnchor', () => {
  it('moves the caret with the pan a pinch-zoom applies', () => {
    const box = { width: 200, height: 400, offsetLeft: 60, offsetTop: 120 }
    expect(toVisibleAnchor({ left: 100, top: 300, bottom: 320 }, box)).toEqual({
      left: 40,
      top: 180,
      bottom: 200,
    })
  })
})

describe('caret menu placement with the keyboard open', () => {
  const size = { width: 288, height: 288 }

  it('opens below the caret when the whole page is visible', () => {
    const box = readVisibleViewport(fakeWindow({ width: 390, height: 844 }))
    const place = placeMenu({
      anchor: toVisibleAnchor({ left: 24, top: 300, bottom: 320 }, box),
      viewport: { width: box.width, height: box.height },
      size,
      dir: 'ltr',
    })
    expect(place.above).toBe(false)
    expect(place.top).toBe(324)
  })

  it('flips above the caret instead of landing under the keyboard', () => {
    // iPhone-sized page, keyboard open: the visible box stops at 402px.
    const box = readVisibleViewport(
      fakeWindow({ width: 390, height: 844 }, { width: 390, height: 402 }),
    )
    const anchor = toVisibleAnchor({ left: 24, top: 360, bottom: 380 }, box)
    const place = placeMenu({
      anchor,
      viewport: { width: box.width, height: box.height },
      size,
      dir: 'ltr',
    })
    expect(place.above).toBe(true)
    expect(place.top + size.height).toBeLessThanOrEqual(box.height)
  })
})
