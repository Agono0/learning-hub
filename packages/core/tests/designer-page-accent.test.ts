import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ACCENT,
  MIN_CONTRAST,
  PAGE_ACCENT_STEPS,
  accentForBlock,
  accentStep,
  contrastRatio,
  pageAccent,
  printAccent,
} from '../src/pages/accent'

const lightSurface = '#ffffff'
const darkSurface = '#0c0d1b'

describe("a page's own accent (DSG-13200)", () => {
  it('offers only the app own steps', () => {
    expect(PAGE_ACCENT_STEPS.map((step) => step.name)).toEqual([
      'indigo',
      'teal',
      'amber',
      'rose',
      'slate',
    ])
    expect(accentStep('chartreuse')).toBeNull()
    expect(accentStep(null)).toBeNull()
  })

  it('paints a stored accent that reads on the surface', () => {
    const accent = pageAccent('rose', lightSurface)
    expect(accent.color).toBe('#be123c')
    expect(accent.fellBack).toBe(false)
    expect(accent.vars['--page-accent']).toBe('#be123c')
  })

  it('uses the app pair when the accent does not read, and keeps the stored colour', () => {
    const accent = pageAccent('amber', darkSurface)
    expect(contrastRatio('#b45309', darkSurface)).toBeLessThan(MIN_CONTRAST)
    expect(accent.color).toBe(DEFAULT_ACCENT.value)
    expect(accent.fellBack).toBe(true)
    expect(accent.stored).toBe('amber')
  })

  it('never invents an accent for a page without one', () => {
    const accent = pageAccent(null, lightSurface)
    expect(accent.stored).toBeNull()
    expect(accent.fellBack).toBe(false)
    expect(accent.color).toBe(DEFAULT_ACCENT.value)
  })

  it('keeps a block own colour over the page accent', () => {
    const accent = pageAccent('teal', lightSurface)
    expect(accentForBlock('#123456', accent)).toBe('#123456')
    expect(accentForBlock(null, accent)).toBe(accent.color)
  })

  it('measures contrast the way the rule needs', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
  })

  it('prints the same accent the screen shows', () => {
    const accent = pageAccent('teal', lightSurface)
    expect(printAccent(accent)).toBe(accent.color)
    const failing = pageAccent('amber', darkSurface)
    expect(printAccent(failing)).toBe(DEFAULT_ACCENT.value)
  })
})
