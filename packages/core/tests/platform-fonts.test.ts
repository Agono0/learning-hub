import { describe, expect, it } from 'vitest'
import {
  MAX_TEXT_SCALE_PERCENT,
  MONOSPACE_FONT_STACK,
  UI_FONT_STACK,
  arabicJustification,
  arabicShapingSafe,
  bidiWrapping,
  fixedTextHeightAllowed,
  fontLoadingBlocksPaint,
  fontStack,
  hyphenationAllowed,
  layoutSurvivesTextScale,
  sizePinningAllowed,
  truncateAfterBidiResolution,
  unbrokenStringHandling,
} from '../src/platform-fonts'

describe('font stacks', () => {
  it('prefers the system font and monospace for code (PLAT-290)', () => {
    expect(fontStack('ui')).toBe(UI_FONT_STACK)
    expect(fontStack('arabic')).toBe(UI_FONT_STACK)
    expect(fontStack('code')).toBe(MONOSPACE_FONT_STACK)
    expect(arabicShapingSafe(fontStack('arabic'))).toBe(true)
    expect(fontLoadingBlocksPaint()).toBe(false)
  })
})

describe('text scaling', () => {
  it('survives 200 percent scale and pins only code and tables (PLAT-291)', () => {
    expect(MAX_TEXT_SCALE_PERCENT).toBe(200)
    expect(layoutSurvivesTextScale(200)).toBe(true)
    expect(layoutSurvivesTextScale(201)).toBe(false)
    expect(sizePinningAllowed('prose')).toBe(false)
    expect(sizePinningAllowed('code')).toBe(true)
    expect(sizePinningAllowed('table')).toBe(true)
    expect(fixedTextHeightAllowed()).toBe(false)
  })
})

describe('bidi and breaking', () => {
  it('isolates user content and truncates after bidi resolution (PLAT-292)', () => {
    expect(bidiWrapping()).toBe('isolate')
    expect(truncateAfterBidiResolution()).toBe(true)
  })

  it('never hyphenates Arabic and never overflows unbroken strings (PLAT-293)', () => {
    expect(hyphenationAllowed('arabic')).toBe(false)
    expect(hyphenationAllowed('latin')).toBe(true)
    expect(unbrokenStringHandling()).toBe('break-opportunity')
    expect(arabicJustification(true)).toBe('kashida')
    expect(arabicJustification(false)).toBe('left')
  })
})
