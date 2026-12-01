import { describe, expect, it } from 'vitest'
import {
  LINE_WIDTH_MAX_CHARS,
  MARGIN_STEPS,
  hyphenationAvailable,
  resolveLayout,
} from '../src/reading/margins'

describe('layout', () => {
  it('takes margins in steps', () => {
    expect(resolveLayout(1000, { marginStep: 0 }).marginPx).toBe(0)
    expect(resolveLayout(1000, { marginStep: 4 }).marginPx).toBe(64)
    expect(MARGIN_STEPS).toHaveLength(5)
  })

  it('clamps a stored step that is out of range', () => {
    expect(resolveLayout(1000, { marginStep: 99 }).marginPx).toBe(64)
    expect(resolveLayout(1000, { marginStep: -3 }).marginPx).toBe(0)
  })

  it('uses two columns only when the screen is wide enough', () => {
    expect(resolveLayout(1200).columns).toBe(2)
    expect(resolveLayout(700).columns).toBe(1)
    expect(resolveLayout(1200, { columns: 'one' }).columns).toBe(1)
    expect(resolveLayout(700, { columns: 'two' }).columns).toBe(1)
  })

  it('caps a line at 80 characters', () => {
    const wide = resolveLayout(2000, { columns: 'one', marginStep: 0 })
    expect(wide.maxTextWidthPx).toBe(LINE_WIDTH_MAX_CHARS * 9)
  })

  it('offers hyphenation only for the languages it can break', () => {
    expect(hyphenationAvailable('en-GB')).toBe(true)
    expect(hyphenationAvailable('ar')).toBe(false)
    expect(hyphenationAvailable(null)).toBe(false)
  })
})
