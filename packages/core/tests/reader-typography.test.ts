import { describe, expect, it } from 'vitest'
import { ARABIC_SIZES, LATIN_SIZES } from '../src/reading/arabic-fonts'
import { DEFAULT_READER_SETTINGS } from '../src/reading/reader-settings'
import { applyType, pageStyle, scriptFor } from '../src/reading/reader-typography'

describe('applyType', () => {
  it('gives Arabic text a larger size than Latin at the same setting', () => {
    const level = 2
    const arabic = applyType({ ...DEFAULT_READER_SETTINGS, sizeLevel: level }, 'rtl')
    const latin = applyType({ ...DEFAULT_READER_SETTINGS, sizeLevel: level }, 'ltr')
    expect(arabic.fontSizePx).toBe(ARABIC_SIZES[level])
    expect(latin.fontSizePx).toBe(LATIN_SIZES[level])
    expect(arabic.fontSizePx).toBeGreaterThan(latin.fontSizePx)
  })

  it('names an Arabic face first in the stack for Arabic text', () => {
    const type = applyType(DEFAULT_READER_SETTINGS, 'rtl')
    expect(type.fontFamily.startsWith("'Noto Naskh Arabic'")).toBe(true)
  })

  it('refuses a Latin-only face for Arabic text and says why', () => {
    const type = applyType({ ...DEFAULT_READER_SETTINGS, fontId: 'serif-latin' }, 'rtl')
    expect(type.font.id).not.toBe('serif-latin')
    expect(type.noticeKey).toBe('l6.arabicFonts.latinOnly')
  })

  it('uses the chosen Arabic face when the reader picked one', () => {
    const type = applyType({ ...DEFAULT_READER_SETTINGS, fontId: 'amiri' }, 'rtl')
    expect(type.font.id).toBe('amiri')
    expect(type.fontFamily.startsWith("'Amiri'")).toBe(true)
    expect(type.noticeKey).toBeNull()
  })

  it('keeps the line height inside the readable range', () => {
    expect(applyType({ ...DEFAULT_READER_SETTINGS, lineHeight: 0.2 }, 'rtl').lineHeight).toBe(1.4)
    expect(applyType({ ...DEFAULT_READER_SETTINGS, lineHeight: 4 }, 'rtl').lineHeight).toBe(2.2)
  })
})

describe('pageStyle', () => {
  it('hands the DOM the numbers, in pixels and unitless line height', () => {
    const style = pageStyle(applyType(DEFAULT_READER_SETTINGS, 'rtl'))
    expect(style.fontSize).toBe(`${ARABIC_SIZES[2]}px`)
    expect(style.lineHeight).toBe('1.7')
    expect(style.fontFamily).toContain('Noto Naskh Arabic')
  })
})

describe('scriptFor', () => {
  it('reads a right-to-left page as Arabic', () => {
    expect(scriptFor('rtl')).toBe('arabic')
    expect(scriptFor('ltr')).toBe('latin')
  })
})
