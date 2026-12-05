import { describe, expect, it } from 'vitest'
import {
  HIGHLIGHT_KIND_KEYS,
  einkMode,
  highlightPattern,
  readerSurfaceStyle,
} from '../src/reading/eink'
import { READING_THEMES, readingTheme } from '../src/reading/themes'

describe('e-ink mode', () => {
  it('turns motion off and scrolls instantly', () => {
    const style = readerSurfaceStyle({ theme: READING_THEMES.light, eink: true })
    expect(style.still).toBe(true)
    expect(style.transition).toBe('none')
    expect(style.scrollBehavior).toBe('auto')
  })

  it('keeps the page moving when e-ink is off', () => {
    const style = readerSurfaceStyle({ theme: READING_THEMES.light, eink: false })
    expect(style.still).toBe(false)
    expect(style.scrollBehavior).toBe('smooth')
    expect(style.transition).not.toBe('none')
  })

  it('treats the e-ink theme itself as still, whatever the switch says', () => {
    const style = readerSurfaceStyle({ theme: readingTheme('eink'), eink: false })
    expect(style.still).toBe(true)
    expect(style.scrollBehavior).toBe('auto')
  })

  it('draws highlights as patterns instead of colour fills', () => {
    expect(readerSurfaceStyle({ theme: READING_THEMES.light, eink: true }).highlight).toBe(
      'pattern',
    )
    expect(readerSurfaceStyle({ theme: READING_THEMES.light, eink: false }).highlight).toBe('fill')
  })

  it('gives every kind its own pattern so colour is never the only signal', () => {
    const kinds = ['highlight', 'note', 'bookmark', 'flag'] as const
    const patterns = kinds.map(highlightPattern)
    expect(new Set(patterns).size).toBe(kinds.length)
    for (const kind of kinds) expect(HIGHLIGHT_KIND_KEYS[kind]).toMatch(/^l6\.reader\.kind\./)
    expect(readerSurfaceStyle({ theme: READING_THEMES.eink, eink: true }).signalsHaveShape).toBe(
      true,
    )
  })

  it('shows images in grey, dithered only when asked, and never inverted', () => {
    expect(readerSurfaceStyle({ theme: READING_THEMES.light, eink: false }).images).toBe('colour')
    expect(readerSurfaceStyle({ theme: READING_THEMES.light, eink: true }).images).toBe('greyscale')
    expect(
      readerSurfaceStyle({ theme: READING_THEMES.light, eink: true, dither: true }).images,
    ).toBe('greyscale-dither')
    const style = readerSurfaceStyle({ theme: READING_THEMES.eink, eink: true, dither: true })
    expect(JSON.stringify(style)).not.toMatch(/invert/)
  })

  it('is manual: only the stored switch turns it on', () => {
    expect(einkMode(true)).toBe(true)
    expect(einkMode('true')).toBe(true)
    expect(einkMode(false)).toBe(false)
    expect(einkMode(undefined)).toBe(false)
    expect(einkMode(null)).toBe(false)
    expect(einkMode('yes')).toBe(false)
    expect(einkMode(1)).toBe(false)
  })
})
