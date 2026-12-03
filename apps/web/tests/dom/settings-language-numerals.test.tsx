/**
 * The numeral preference at the surface that sets it (LAN-006, SET-007).
 *
 * The section stores `language.numerals` and its preview row has to show what
 * that choice does - to a plain number and to a counted sentence. These assert
 * on rendered output after the control is used, not on the stored value: change
 * the select, read the preview, and the digits and the grouping have to move.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { LanguageSection } from '../../app/settings/sections/LanguageSection'

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

const mount = () => {
  const { container } = render(<LanguageSection />)
  const preview = () => container.querySelector('[data-preview="language"]')?.textContent ?? ''
  return { container, preview }
}

describe('the language section preview shows the numerals choice', () => {
  it('renders Western digits and grouped numbers by default', () => {
    const { preview } = mount()
    expect(preview()).toContain('12,345.6')
    expect(preview()).toContain('5,000 cards in this deck')
  })

  it('moves every number in the preview to Arabic-Indic digits when arab is chosen', () => {
    const { preview } = mount()
    fireEvent.change(document.getElementById('language-numerals')!, { target: { value: 'arab' } })
    expect(preview()).toContain('١٢٬٣٤٥')
    expect(preview()).toContain('٥٬٠٠٠ cards in this deck')
    expect(preview()).not.toContain('12,345')
  })

  it('renders the counted sentence in Arabic with Arabic-Indic digits under ar', () => {
    const { preview } = mount()
    fireEvent.change(document.getElementById('language-locale')!, { target: { value: 'ar' } })
    fireEvent.change(document.getElementById('language-numerals')!, { target: { value: 'arab' } })
    expect(preview()).toContain('بطاقة')
    expect(preview()).toContain('٥٬٠٠٠')
  })

  it('keeps the counted sentence in Western digits when latn overrides an Arabic locale', () => {
    const { preview } = mount()
    fireEvent.change(document.getElementById('language-locale')!, { target: { value: 'ar' } })
    fireEvent.change(document.getElementById('language-numerals')!, { target: { value: 'latn' } })
    expect(preview()).toContain('5,000')
    expect(preview()).not.toContain('٥٬٠٠٠')
  })
})
