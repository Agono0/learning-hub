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

/**
 * The row's clock, not only its digits.
 *
 * The row renders a fixed reference instant (LanguageSection.tsx:74), so these
 * assertions are about the rendering path and never about today's date. Each
 * expected string is computed here with an explicit timeZone read from the
 * environment: the assertion pins the zone it expects instead of leaning on a
 * suite-wide default that every other dom test would then inherit.
 */
describe('the preview row renders the reference instant, not just its digits', () => {
  const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone
  const REF = new Date(2026, 0, 15, 9, 30)
  const part = (name: string) =>
    document.querySelector(`[data-preview-part="${name}"]`)?.textContent ?? ''

  it('renders the reference date and time through the formatter, in the zone the test names', () => {
    mount()
    const expectedDate = new Intl.DateTimeFormat('en-u-nu-latn', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: ZONE,
    }).format(REF)
    const expectedTime = new Intl.DateTimeFormat('en-u-nu-latn', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: ZONE,
    }).format(REF)
    expect(part('date')).toBe(expectedDate)
    expect(part('time')).toBe(expectedTime)
    expect(part('time')).toContain('09:30')
  })

  it('moves the clock and the duration to Arabic-Indic digits under arab', () => {
    mount()
    fireEvent.change(document.getElementById('language-numerals')!, { target: { value: 'arab' } })
    const expectedTime = new Intl.DateTimeFormat('en-u-nu-arab', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: ZONE,
    }).format(REF)
    expect(part('time')).toBe(expectedTime)
    expect(part('time')).toMatch(/[\u0660-\u0669]/)
    expect(part('duration')).toBe('\u0661:\u0663\u0665')
  })

  it('renders the date in Arabic, with Arabic-Indic digits, under ar', () => {
    mount()
    fireEvent.change(document.getElementById('language-locale')!, { target: { value: 'ar' } })
    fireEvent.change(document.getElementById('language-numerals')!, { target: { value: 'arab' } })
    expect(part('date')).toContain('\u064a\u0646\u0627\u064a\u0631')
    expect(part('date')).toMatch(/[\u0660-\u0669]/)
  })

  it('keeps the duration in Western digits when latn overrides an Arabic locale', () => {
    mount()
    fireEvent.change(document.getElementById('language-locale')!, { target: { value: 'ar' } })
    fireEvent.change(document.getElementById('language-numerals')!, { target: { value: 'latn' } })
    expect(part('duration')).toBe('1:35')
  })
})
