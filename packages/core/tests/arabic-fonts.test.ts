import { describe, expect, it } from 'vitest'
import {
  ARABIC_SIZES,
  LATIN_SIZES,
  LINE_HEIGHT_DEFAULT,
  LINE_HEIGHT_MAX,
  LINE_HEIGHT_MIN,
  PREVIEW_KEY,
  chooseFont,
  findFont,
  fontSize,
  fontsFor,
  lineHeight,
  planFontDownload,
} from '../src/reading/arabic-fonts'

describe('font choice (VRT-004 rules 1 and 5)', () => {
  it('refuses a Latin only font for Arabic text and says why', () => {
    const choice = chooseFont('serif-latin', true)
    expect(choice.noticeKey).toBe('l6.arabicFonts.latinOnly')
    expect(choice.font.scripts).toContain('arabic')
  })

  it('uses the Latin face when the text is Latin', () => {
    expect(chooseFont('serif-latin', false).font.id).toBe('serif-latin')
    expect(chooseFont('serif-latin', false).noticeKey).toBeNull()
  })

  it('falls back to an Arabic face for an unknown id without inventing a notice', () => {
    expect(chooseFont('missing', true).font.scripts).toContain('arabic')
    expect(chooseFont('missing', true).noticeKey).toBeNull()
  })

  it('records a licence for every face it offers', () => {
    for (const font of fontsFor('arabic')) expect(font.licence.length).toBeGreaterThan(0)
  })
})

describe('sizes and spacing (VRT-004 rules 2 to 4)', () => {
  it('uses a separate, larger scale for Arabic at the same level', () => {
    expect(fontSize('arabic', 2)).toBeGreaterThan(fontSize('latin', 2))
    expect(ARABIC_SIZES).not.toEqual(LATIN_SIZES)
  })

  it('clamps a level past either end of the scale', () => {
    expect(fontSize('latin', -3)).toBe(LATIN_SIZES[0])
    expect(fontSize('latin', 99)).toBe(LATIN_SIZES[LATIN_SIZES.length - 1])
  })

  it('defaults line spacing to 1.7 and clamps a value outside the range', () => {
    expect(lineHeight(undefined)).toBe(LINE_HEIGHT_DEFAULT)
    expect(lineHeight(Number.NaN)).toBe(LINE_HEIGHT_DEFAULT)
    expect(lineHeight(3)).toBe(LINE_HEIGHT_MAX)
    expect(lineHeight(1)).toBe(LINE_HEIGHT_MIN)
  })

  it('names preview copy for the picker', () => {
    expect(PREVIEW_KEY).toBe('l6.arabicFonts.preview')
  })
})

describe('download caps (VRT-004 rule 6)', () => {
  const amiri = findFont('amiri')!
  const bundled = findFont('noto-naskh-arabic')!

  it('never downloads a system or bundled face', () => {
    expect(planFontDownload(bundled, [], 0)).toEqual({ ok: true, download: false, bytes: 0 })
    expect(planFontDownload(findFont('system-arabic')!, [], 0)).toEqual({
      ok: true,
      download: false,
      bytes: 0,
    })
  })

  it('does not fetch a face that is already cached', () => {
    expect(planFontDownload(amiri, ['amiri'], 0)).toEqual({ ok: true, download: false, bytes: 0 })
  })

  it('refuses a face over the per font cap', () => {
    expect(planFontDownload(amiri, [], 0, { maxFontBytes: 1000 })).toEqual({
      ok: false,
      reasonKey: 'l6.arabicFonts.downloadTooBig',
    })
  })

  it('refuses a face that would push the cache over its cap', () => {
    expect(planFontDownload(amiri, [], 20_000_000)).toEqual({
      ok: false,
      reasonKey: 'l6.arabicFonts.cacheFull',
    })
  })

  it('downloads a face that fits', () => {
    expect(planFontDownload(amiri, [], 0)).toEqual({
      ok: true,
      download: true,
      bytes: amiri.bytes,
    })
  })
})
