/** Reading themes and their contrast floors (spec 18/07 RAX-006, RAX-008). */
import { describe, expect, it } from 'vitest'
import {
  READING_THEMES,
  readingTheme,
  readingThemeList,
  themeContrast,
} from '../src/reading/themes'

describe('reading themes', () => {
  it('meets its contrast floors in every theme', () => {
    for (const theme of readingThemeList()) {
      const contrast = themeContrast(theme)
      expect(contrast.ok, `${theme.id} text ${contrast.text.toFixed(2)}`).toBe(true)
    }
  })

  it('keeps the ink layer visible on every page', () => {
    for (const theme of readingThemeList()) {
      expect(themeContrast(theme).ink, theme.id).toBeGreaterThanOrEqual(3)
    }
  })

  it('falls back to light rather than to nothing', () => {
    expect(readingTheme('sepia').id).toBe('sepia')
    expect(readingTheme('nonsense').id).toBe('light')
    expect(readingTheme(null).id).toBe('light')
  })

  it('marks e-ink as still and pure black on white', () => {
    const eink = READING_THEMES.eink
    expect(eink.still).toBe(true)
    expect(eink.background).toBe('#ffffff')
    expect(eink.text).toBe('#000000')
    expect(eink.link).toBe(eink.text)
  })

  it('gives every theme a catalog key and a picker entry', () => {
    const list = readingThemeList()
    expect(list.map((t) => t.id)).toEqual(['light', 'sepia', 'dark', 'contrast', 'eink'])
    for (const theme of list) expect(theme.nameKey.startsWith('l6.reader.theme.')).toBe(true)
  })
})
