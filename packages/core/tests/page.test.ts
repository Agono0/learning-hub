/**
 * @file packages/core/tests/page.test.ts
 * @description How a page turn animates (spec 16.70 TRN-003).
 *
 * The cases follow the rules in order: the three styles exist, fade is the default, the reader's choice
 * is used, and reduced motion forces an instant turn.
 */

import { describe, expect, it } from 'vitest'
import { TRANSITIONS } from '../src/transitions/catalog'
import {
  DEFAULT_PAGE_TURN,
  PAGE_TURN_STYLES,
  pageTurnMs,
  pageTurnStyle,
} from '../src/transitions/page'

describe('TRN-003 page turn animation', () => {
  it('offers slide, fade and none, with fade as the default', () => {
    expect(PAGE_TURN_STYLES).toEqual(['fade', 'slide', 'none'])
    expect(DEFAULT_PAGE_TURN).toBe('fade')
    expect(pageTurnStyle(DEFAULT_PAGE_TURN, false)).toBe('fade')
  })

  it('uses the reader choice', () => {
    expect(pageTurnStyle('slide', false)).toBe('slide')
    expect(pageTurnStyle('none', false)).toBe('none')
    expect(pageTurnStyle('wobble' as never, false)).toBe('fade')
  })

  it('forces an instant turn when motion is reduced', () => {
    expect(pageTurnStyle('slide', true)).toBe('none')
    expect(pageTurnMs(TRANSITIONS.page!, true)).toBe(0)
    expect(pageTurnMs(TRANSITIONS.page!, false)).toBe(TRANSITIONS.page!.ms)
  })
})
