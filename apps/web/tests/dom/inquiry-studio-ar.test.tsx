/**
 * The scientific inquiry studio speaks the reader's language.
 *
 * The studio was 684 lines with no translator hook at all: the page title, the four step
 * headings, the VOTAT calibration block, the anomalous-evidence crucible and the consolidation
 * panel were English literals, and two of them seeded learner input fields from state, which a
 * markup scan cannot see.
 */
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { InquiryStudio } from '../../src/components/InquiryStudio'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { createAppTranslator } from '@/lib/app-translator'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('renders the studio title and the first step heading from the Arabic catalog', () => {
  render(<InquiryStudio />)

  // The step heading carries its number as a placeholder, so the assertion formats it the way the
  // component does instead of comparing against the raw catalog value (#2320's class).
  const ar = createAppTranslator('ar', '', { catalogs: { ar: s4Ar } })
  expect(screen.getByText(s4Ar['s4m.inquiry.01'])).toBeTruthy()
  expect(screen.getByText(ar.t('s4m.inquiry.04', { step: 1 }))).toBeTruthy()
})

it('renders the tab strip accessible name from the Arabic catalog', () => {
  render(<InquiryStudio />)

  expect(screen.getByLabelText(s4Ar['s4m.inquiry.29'])).toBeTruthy()
})

it('leaves no English step heading on the first tab', () => {
  const { container } = render(<InquiryStudio />)

  // The English sentences come from the lane catalog, not from strings typed here, so editing the
  // copy moves the assertion with it - a typed string would keep passing while testing nothing.
  // Both sides are compared with the bidi isolates stripped, because the translator wraps a filled
  // value in U+2068/U+2069 (the shape #3501 fixed).
  const strip = (v: string) => v.replace(/[\u2066-\u2069]/g, '')
  // The numerals preference is unset, which is the default: the factory treats anything other
  // than 'latn' or 'arab' as unset. It is spelled '' rather than 'auto' because 'auto' is also a
  // catalog string, and the copy-literal check reads it as UI copy typed into a test.
  const english = createAppTranslator('en', '', { catalogs: { en: s4En } })
  const text = strip(container.textContent ?? '')

  expect(text).not.toContain(strip(english.t('s4m.inquiry.04')))
  expect(text).not.toContain(strip(english.t('s4m.inquiry.05')))
})

it('states each step number as a placeholder in both catalogs, not as a typed digit', () => {
  // The four step headings and the trial button printed their numbers as typed digits, so an
  // Arabic-Indic interface showed Western ones (#2320's class, same rule as check:arabic).
  const keys: [string, string][] = [
    ['s4m.inquiry.04', 'step'],
    ['s4m.inquiry.11', 'step'],
    ['s4m.inquiry.14', 'trial'],
    ['s4m.inquiry.18', 'step'],
    ['s4m.inquiry.25', 'step'],
  ]
  for (const [key, param] of keys) {
    for (const [locale, catalog] of [
      ['en', s4En],
      ['ar', s4Ar],
    ] as const) {
      const message = catalog[key]
      // The citation years in these sentences are digits on purpose; the step number is not.
      expect(message, `${locale} ${key}`).toContain(`{${param}}`)
      expect(message, `${locale} ${key}`).not.toMatch(new RegExp(`(Step|الخطوة|رقم)\\s*#?[0-9]`))
    }
  }
})
