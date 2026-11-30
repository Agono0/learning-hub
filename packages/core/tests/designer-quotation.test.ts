import { describe, expect, it } from 'vitest'
import {
  QUOTATION_MARK,
  QUOTATION_TYPE_STEP,
  quotationLinkColor,
  quotationView,
} from '../src/blocks/quotation'
import { DEFAULT_ACCENT } from '../src/pages/accent'

describe('a quotation block (DSG-13400)', () => {
  it('keeps the page type and takes only the app size step', () => {
    expect(quotationView({ text: 'Words', direction: 'ltr' }).typeStep).toBe(QUOTATION_TYPE_STEP)
  })

  it('shows the text exactly as typed, with no marks of its own in it', () => {
    const typed = 'He said "this" and left'
    const view = quotationView({ text: typed, direction: 'ltr' })
    expect(view.text).toBe(typed)
    expect(view.text).not.toContain(QUOTATION_MARK)
    expect(view.clamp).toBeNull()
  })

  it('never italicises a quotation the person did not italicise', () => {
    expect(quotationView({ text: 'A', direction: 'ltr' }).italic).toBe(false)
    expect(quotationView({ text: 'A', direction: 'ltr', italic: true }).italic).toBe(true)
  })

  it('puts the mark on the side the text runs from', () => {
    expect(quotationView({ text: 'A', direction: 'ltr' }).markSide).toBe('start')
    // The start side is the right one in Arabic, so the mark flips with the text.
    expect(quotationView({ text: 'نص', direction: 'rtl' }).dir).toBe('rtl')
    expect(quotationView({ text: 'A', direction: 'ltr' }).dir).toBe('ltr')
    expect(quotationView({ text: 'A', direction: 'ltr' }).markFirstLineOnly).toBe(true)
  })

  it('shows an author line only when one was written', () => {
    expect(quotationView({ text: 'A', direction: 'ltr' }).author).toBeNull()
    expect(quotationView({ text: 'A', direction: 'ltr', author: '   ' }).author).toBeNull()
    expect(quotationView({ text: 'A', direction: 'ltr', author: 'Ada' }).author).toBe('Ada')
  })

  it('keeps a link readable inside a quotation', () => {
    expect(quotationLinkColor('#0f766e', '#ffffff')).toBe('#0f766e')
    expect(quotationLinkColor('#fef08a', '#ffffff')).toBe(DEFAULT_ACCENT.value)
    expect(quotationLinkColor(null, '#ffffff')).toBe(DEFAULT_ACCENT.value)
  })
})
