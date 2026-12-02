/**
 * Contrast level marks on the theme picker (ACC-022, THM-001 rule 2).
 *
 * The acceptance for ACC-022 is that switching to AAA re-marks the themes, so
 * the cases below take one palette that passes AA and watch it fail AAA, and one
 * boundary that fails at both levels because non-text contrast has no AAA split.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CONTRAST_LEVEL,
  PALETTE_CONTRAST_PAIRS,
  checkPalette,
  complianceMarks,
  normalizeContrastLevel,
  passingPalettes,
  requiredRatio,
} from '../src/settings/theme-compliance'

/**
 * A palette that clears AA on every pair and fails AAA on its accent: #8a8a8a on
 * white is 3.4:1, which is enough for large accent text at AA and short of the
 * 4.5:1 AAA asks for. That is exactly the palette ACC-022 rule 3 is about, so
 * the re-mark is visible on real tokens.
 */
const GOOD = {
  '--hub-bg': '#ffffff',
  '--hub-panel': '#f9f9f9',
  '--hub-panel-2': '#f4f4f4',
  // 3.4:1 on white: clears the 3:1 a large accent needs at AA and misses the
  // 4.5:1 AAA asks for, which is exactly the re-mark this test is about.
  '--ac-strong': '#8a8a8a',
  '--ac-mid': '#8a8a8a',
  '--hub-border': '#8a8a8a',
  '--hub-border-strong': '#6b6b6b',
}

/** The dark palettes in this repo: the boundary is the weak point. */
const DARK = {
  '--ac-mid': '#6366f1',
  '--hub-bg': '#0c0d1b',
  '--hub-panel': '#141530',
  '--hub-panel-2': '#1b1c3c',
  '--ac-strong': '#4f46e5',
  '--hub-border': '#262858',
  '--hub-border-strong': '#3d3f7e',
}

describe('levels', () => {
  it('defaults to AA and accepts only the two levels', () => {
    expect(DEFAULT_CONTRAST_LEVEL).toBe('AA')
    expect(normalizeContrastLevel('AAA')).toBe('AAA')
    expect(normalizeContrastLevel('aaa')).toBe('AA')
    expect(normalizeContrastLevel(undefined)).toBe('AA')
  })

  it('reads the threshold from the verified table, with non-text fixed at 3:1', () => {
    expect(requiredRatio('AA', {})).toBe(4.5)
    expect(requiredRatio('AAA', {})).toBe(7)
    expect(requiredRatio('AA', { large: true })).toBe(3)
    expect(requiredRatio('AAA', { large: true })).toBe(4.5)
    expect(requiredRatio('AA', { ui: true })).toBe(3)
    expect(requiredRatio('AAA', { ui: true })).toBe(3)
  })
})

describe('one palette', () => {
  it('passes AA and fails AAA on the same tokens, which is the re-mark', () => {
    const aa = checkPalette('good', GOOD, 'AA')
    expect(aa.passes).toBe(true)
    expect(aa.failing).toEqual([])

    const aaa = checkPalette('good', GOOD, 'AAA')
    expect(aaa.passes).toBe(false)
    expect(aaa.failing.length).toBeGreaterThan(0)
    expect(aaa.failing.map((f) => f.id)).toEqual(['accent-on-bg', 'accent-on-panel-2'])
    expect(aaa.failing.every((f) => f.required === 4.5)).toBe(true)
  })

  it('names what failed and the ratio it reached, not just that something did', () => {
    const result = checkPalette('dark', DARK, 'AA')
    const ids = result.failing.map((f) => f.id)
    expect(ids).toContain('border-strong-on-bg')
    const border = result.failing.find((f) => f.id === 'border-strong-on-bg')!
    expect(border.required).toBe(3)
    expect(border.ratio).toBeLessThan(3)
    expect(border.ratio).toBeGreaterThan(1)
  })

  it('treats a missing token as a failure rather than a pass', () => {
    const { '--hub-border-strong': _drop, ...withoutBorder } = DARK
    const result = checkPalette('partial', withoutBorder, 'AA')
    const missing = result.failing.find((f) => f.id === 'border-strong-on-bg')
    expect(missing).toBeDefined()
    expect(missing!.ratio).toBe(0)
  })

  it('checks every declared pair, so a new pair cannot be silently unmeasured', () => {
    const result = checkPalette('good', GOOD, 'AA')
    expect(result.checked.map((c) => c.id)).toEqual(PALETTE_CONTRAST_PAIRS.map((p) => p.id))
  })
})

describe('the whole set', () => {
  it('marks each palette and lists the passing ones in the order given', () => {
    const marks = complianceMarks({ good: GOOD, dark: DARK }, 'AA')
    expect(marks.map((m) => m.palette)).toEqual(['good', 'dark'])
    expect(passingPalettes(marks)).toEqual(['good'])
    expect(marks.find((m) => m.palette === 'dark')!.failing.length).toBeGreaterThan(0)
  })

  it('a level change re-marks every palette', () => {
    const atAA = complianceMarks({ good: GOOD }, 'AA')
    const atAAA = complianceMarks({ good: GOOD }, 'AAA')
    expect(atAA[0].passes).toBe(true)
    expect(atAAA[0].passes).toBe(false)
    expect(atAAA[0].level).toBe('AAA')
  })
})
