import { describe, expect, it } from 'vitest'
import { a11ySuggestion } from '../src/prompts/a11y'

describe('accessibility prompt (NDG-005)', () => {
  it('appears once and then stays quiet', () => {
    const first = a11ySuggestion(
      { textScale: 0.8, contrastLow: false },
      { shown: false, enabled: true, dismissed: false },
    )
    expect(first.show).toBe(true)
    expect(first.setting).toEqual({ textScale: 1.15 })
    const second = a11ySuggestion(
      { textScale: 0.8, contrastLow: false },
      { shown: true, enabled: true, dismissed: false },
    )
    expect(second.show).toBe(false)
  })

  it('stays quiet when the text is already readable', () => {
    expect(
      a11ySuggestion(
        { textScale: 1, contrastLow: false },
        { shown: false, enabled: true, dismissed: false },
      ).show,
    ).toBe(false)
  })

  it('appears for low contrast as well as small text', () => {
    expect(
      a11ySuggestion(
        { textScale: 1, contrastLow: true },
        { shown: false, enabled: true, dismissed: false },
      ).show,
    ).toBe(true)
  })

  it('respects a dismissal and the off switch', () => {
    expect(
      a11ySuggestion(
        { textScale: 0.7, contrastLow: true },
        { shown: false, enabled: true, dismissed: true },
      ).show,
    ).toBe(false)
    expect(
      a11ySuggestion(
        { textScale: 0.7, contrastLow: true },
        { shown: false, enabled: false, dismissed: false },
      ).show,
    ).toBe(false)
  })
})
