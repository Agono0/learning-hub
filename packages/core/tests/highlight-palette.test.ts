/**
 * Highlight colours and meanings (spec 18.03, ANN-004).
 *
 * The four acceptance lines are the tests: the defaults differ in greyscale, a meaning shows in the
 * legend, a custom colour that fails contrast is refused, and every default keeps text readable.
 */
import { describe, it, expect } from 'vitest'
import {
  DEFAULT_HIGHLIGHT_PALETTE,
  HIGHLIGHT_SLOTS,
  MAX_HIGHLIGHT_CONTRAST,
  checkHighlightColor,
  contrastRatio,
  distinctInGreyscale,
  relativeLuminance,
  swatchLabel,
  withColor,
  withMeaning,
} from '../src/annotations/palette'

describe('default palette', () => {
  it('has the four slots in order', () => {
    expect(DEFAULT_HIGHLIGHT_PALETTE.map((c) => c.slot)).toEqual([...HIGHLIGHT_SLOTS])
  })

  it('is distinguishable in greyscale', () => {
    expect(distinctInGreyscale(DEFAULT_HIGHLIGHT_PALETTE)).toBe(true)
  })

  it('keeps every default under the contrast ceiling, so text stays readable', () => {
    for (const color of DEFAULT_HIGHLIGHT_PALETTE) {
      expect(contrastRatio(color.hex, '#ffffff')).toBeLessThanOrEqual(MAX_HIGHLIGHT_CONTRAST)
    }
  })

  it('starts with no meanings, because a meaning the reader did not choose is noise', () => {
    expect(DEFAULT_HIGHLIGHT_PALETTE.every((c) => c.meaning === '')).toBe(true)
  })
})

describe('contrast maths', () => {
  it('reads luminance in the WCAG order: white 1, black 0', () => {
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 3)
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 3)
  })

  it('gives black on white 21:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1)
  })

  it('returns NaN for a colour it cannot read instead of guessing', () => {
    expect(Number.isNaN(relativeLuminance('yellow'))).toBe(true)
    expect(Number.isNaN(contrastRatio('#12345', '#ffffff'))).toBe(true)
  })
})

describe('checkHighlightColor', () => {
  it('accepts a light colour and reports its ratio', () => {
    const check = checkHighlightColor('#fdf6b2')
    expect(check.ok).toBe(true)
    if (check.ok) expect(check.contrast).toBeLessThanOrEqual(MAX_HIGHLIGHT_CONTRAST)
  })

  it('normalises the case of an accepted colour', () => {
    const check = checkHighlightColor('#FDF6B2')
    expect(check.ok && check.hex).toBe('#fdf6b2')
  })

  it('refuses a dark colour, and says it was contrast', () => {
    const check = checkHighlightColor('#333333')
    expect(check).toEqual({ ok: false, error: 'contrast', contrast: expect.any(Number) })
  })

  it('refuses a malformed colour, and says it was the format', () => {
    expect(checkHighlightColor('red').ok).toBe(false)
    expect(checkHighlightColor('#fff').ok).toBe(false)
  })

  it('judges against the page it will sit on, not always white', () => {
    // A light yellow on a dark page is high contrast and must be refused there.
    const onDark = checkHighlightColor('#fdf6b2', '#111111')
    expect(onDark.ok).toBe(false)
  })
})

describe('withMeaning', () => {
  it('sets one slot and leaves the others alone', () => {
    const next = withMeaning(DEFAULT_HIGHLIGHT_PALETTE, 'green', 'definition')
    expect(next.find((c) => c.slot === 'green')?.meaning).toBe('definition')
    expect(next.find((c) => c.slot === 'yellow')?.meaning).toBe('')
  })

  it('collapses whitespace, trims, and caps the length', () => {
    const long = 'x'.repeat(60)
    const next = withMeaning(DEFAULT_HIGHLIGHT_PALETTE, 'blue', `  two   words ${long} `)
    const meaning = next.find((c) => c.slot === 'blue')!.meaning
    expect(meaning.startsWith('two words ')).toBe(true)
    expect(meaning.length).toBe(40)
  })

  it('clears a meaning when given an empty string', () => {
    const set = withMeaning(DEFAULT_HIGHLIGHT_PALETTE, 'pink', 'exam')
    expect(withMeaning(set, 'pink', '   ').find((c) => c.slot === 'pink')?.meaning).toBe('')
  })

  it('does not mutate the palette it was given', () => {
    const before = JSON.stringify(DEFAULT_HIGHLIGHT_PALETTE)
    withMeaning(DEFAULT_HIGHLIGHT_PALETTE, 'yellow', 'important')
    expect(JSON.stringify(DEFAULT_HIGHLIGHT_PALETTE)).toBe(before)
  })
})

describe('withColor', () => {
  it('takes a colour that passes and reports no error', () => {
    const { palette, error } = withColor(DEFAULT_HIGHLIGHT_PALETTE, 'yellow', '#fff3a8')
    expect(error).toBeNull()
    expect(palette.find((c) => c.slot === 'yellow')?.hex).toBe('#fff3a8')
  })

  it('refuses a colour that fails and leaves the palette as it was', () => {
    const { palette, error } = withColor(DEFAULT_HIGHLIGHT_PALETTE, 'yellow', '#222222')
    expect(error).toBe('contrast')
    expect(palette).toEqual([...DEFAULT_HIGHLIGHT_PALETTE])
  })
})

describe('swatchLabel', () => {
  it('names the colour when there is no meaning', () => {
    expect(swatchLabel({ slot: 'yellow', hex: '#fdf6b2', meaning: '' }, 'Yellow')).toBe('Yellow')
  })

  it('names the colour and the meaning when there is one, so colour is never alone', () => {
    expect(swatchLabel({ slot: 'green', hex: '#d6f2c9', meaning: 'definition' }, 'Green')).toBe(
      'Green: definition',
    )
  })
})
