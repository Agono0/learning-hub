/**
 * @file packages/core/tests/safe-area.test.ts
 * @description Keeping content out of notches, cutouts and system bars (spec 16.42 DSP-001).
 *
 * The cases follow the rules in order: content pads by the insets while the background extends, a
 * landscape cutout is found on the side it is on, a hinge pushes content rather than padding an edge,
 * and full screen reading keeps its sides and always offers a way back.
 */

import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_EXTENDS,
  NO_INSETS,
  avoidHinge,
  contentPadding,
  landscapeCutoutSide,
  showsExitAffordance,
  type Insets,
} from '../src/display/safe-area'

const insets: Insets = { top: 47, right: 0, bottom: 34, left: 0 }
const cutoutRight: Insets = { top: 0, right: 44, bottom: 21, left: 0 }

describe('DSP-001 safe areas and cutouts', () => {
  it('pads the content by the insets, and lets the background extend', () => {
    expect(BACKGROUND_EXTENDS).toBe(true)
    expect(contentPadding(insets)).toEqual(insets)
    expect(contentPadding(NO_INSETS)).toEqual(NO_INSETS)
  })

  it('drops the bar padding in full screen and keeps the sides', () => {
    expect(contentPadding(cutoutRight, { fullScreen: true })).toEqual({
      top: 0,
      right: 44,
      bottom: 0,
      left: 0,
    })
  })

  it('always offers a way back from full screen', () => {
    expect(showsExitAffordance(true)).toBe(true)
    expect(showsExitAffordance(false)).toBe(false)
  })

  it('finds the side a landscape cutout is on', () => {
    expect(landscapeCutoutSide(cutoutRight)).toBe('right')
    expect(landscapeCutoutSide({ top: 0, right: 0, bottom: 0, left: 30 })).toBe('left')
    expect(landscapeCutoutSide(insets)).toBeNull()
    expect(landscapeCutoutSide(NO_INSETS)).toBeNull()
  })

  it('pushes content clear of a hinge instead of padding one edge', () => {
    expect(avoidHinge(insets, null)).toEqual(insets)
    expect(avoidHinge(insets, { width: 20, side: 'left' })).toEqual({ ...insets, left: 20 })
    expect(avoidHinge(cutoutRight, { width: 20, side: 'right' })).toEqual({
      ...cutoutRight,
      right: 64,
    })
    expect(avoidHinge(insets, { width: -5, side: 'left' })).toEqual(insets)
  })
})
