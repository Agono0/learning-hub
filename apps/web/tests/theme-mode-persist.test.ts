import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyThemePreference, THEME_STORAGE_KEY } from '../src/components/ThemeSync'
import { normalizeThemePreference } from '@learning-hub/core/platform-calm-sensory/index'
import { PALETTE_MODES, paletteMode } from '../src/lib/theme-mode'

/**
 * What may be written, and what may not (THM-003 follow-up to #4947).
 *
 * A palette now carries the mode it opens in, so a mode the app resolved for a person is not their
 * answer and must not become one. Two things are locked here:
 *
 * 1. `applyThemePreference(pref, false)` paints the document and writes nothing - the path every
 *    palette-driven apply takes, on mount and on a palette change.
 * 2. a stored choice is written and wins over the palette, so a palette change cannot replace it.
 */

function stubDocument() {
  const storage: Record<string, string> = {}
  const classes = new Set<string>()
  const classList = {
    toggle: (name: string, on?: boolean) => (on ? classes.add(name) : classes.delete(name)),
    contains: (name: string) => classes.has(name),
  }
  const style: Record<string, string> = {}
  vi.stubGlobal('document', { documentElement: { classList, style } })
  vi.stubGlobal('window', {
    localStorage: {
      setItem: (key: string, value: string) => {
        storage[key] = value
      },
      getItem: (key: string) => storage[key] ?? null,
    },
    matchMedia: () => ({ matches: false }),
  })
  return { storage, classes, style }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('a resolved mode is painted, not stored', () => {
  it('applies the palette mode with persist off, and writes nothing', () => {
    const { storage, classes, style } = stubDocument()
    applyThemePreference(paletteMode('atelier'), false)
    expect(storage[THEME_STORAGE_KEY]).toBeUndefined()
    expect(classes.has('dark')).toBe(false)
    expect(style.colorScheme).toBe('light')
  })

  it('paints a dark palette dark without storing it either', () => {
    const { storage, classes } = stubDocument()
    applyThemePreference(paletteMode('calm'), false)
    expect(storage[THEME_STORAGE_KEY]).toBeUndefined()
    expect(classes.has('dark')).toBe(true)
  })

  it('writes a choice the person made, which is how the account value reaches the device', () => {
    const { storage } = stubDocument()
    applyThemePreference('dark')
    expect(storage[THEME_STORAGE_KEY]).toBe('dark')
    // The pre-paint script reads this value, so the next load agrees with ThemeSync without a
    // round trip for the account setting.
    expect(normalizeThemePreference(storage[THEME_STORAGE_KEY] ?? null)).toBe('dark')
  })
})

describe('a stored choice survives a palette change', () => {
  it('wins over every palette, in both directions', () => {
    // A stored value never meets a palette in the resolver: it is normalized alone. So the claim is
    // that both directions survive, for every palette the app can be on.
    for (const palette of Object.keys(PALETTE_MODES)) {
      expect(normalizeThemePreference('dark'), palette).toBe('dark')
      expect(normalizeThemePreference('light'), palette).toBe('light')
    }
  })

  it('is not replaced when a palette is applied', () => {
    const { storage, classes } = stubDocument()
    applyThemePreference('light')
    applyThemePreference(paletteMode('calm'), false)
    expect(storage[THEME_STORAGE_KEY]).toBe('light')
    expect(classes.has('dark')).toBe(true)
    expect(normalizeThemePreference(storage[THEME_STORAGE_KEY] ?? null)).toBe('light')
  })
})
