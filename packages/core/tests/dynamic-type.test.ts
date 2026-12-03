/**
 * @file packages/core/tests/dynamic-type.test.ts
 * @description Text that scales with the operating system and does not clip (spec 16.42 DSP-002).
 *
 * The cases follow the rules in order: the scale is clamped but never below one, sizes scale to whole
 * pixels, icons scale with the text, the layout goes to one column, and a truncated line reveals its
 * full text on focus.
 */

import { describe, expect, it } from 'vitest'
import {
  MAX_TEXT_SCALE,
  SINGLE_COLUMN_SCALE,
  SINGLE_COLUMN_WIDTH_PX,
  clampTextScale,
  iconSize,
  needsSingleColumn,
  revealsFullTextOnFocus,
  scaledPx,
} from '../src/display/dynamic-type'

describe('DSP-002 dynamic type', () => {
  it('honours the largest accessibility size and never scales below one', () => {
    expect(MAX_TEXT_SCALE).toBe(2)
    expect(clampTextScale(2)).toBe(2)
    expect(clampTextScale(3.5)).toBe(2)
    expect(clampTextScale(0.5)).toBe(1)
    expect(clampTextScale(Number.NaN)).toBe(1)
  })

  it('scales sizes to whole pixels', () => {
    expect(scaledPx(14, 1)).toBe(14)
    expect(scaledPx(14, 1.5)).toBe(21)
    expect(scaledPx(15, 1.15)).toBe(17)
    expect(scaledPx(-4, 1)).toBe(0)
  })

  it('grows icons with the text beside them', () => {
    expect(iconSize(20, 2)).toBe(40)
    expect(iconSize(20, 1)).toBe(20)
  })

  it('goes to one column on a large scale or a narrow screen', () => {
    expect(SINGLE_COLUMN_SCALE).toBe(1.6)
    expect(SINGLE_COLUMN_WIDTH_PX).toBe(420)
    expect(needsSingleColumn(1, 900)).toBe(false)
    expect(needsSingleColumn(1.6, 900)).toBe(true)
    expect(needsSingleColumn(1, 380)).toBe(true)
  })

  it('reveals a truncated line in full on focus', () => {
    expect(revealsFullTextOnFocus(true)).toBe(true)
    expect(revealsFullTextOnFocus(false)).toBe(false)
  })
})
