/**
 * The anchored instruction studio speaks the reader's language.
 *
 * The studio was 630 lines with no translator hook at all: the page shell, the case
 * selector, the sub-goal decomposition, the sensitivity panel and the synthesis panel
 * were all English literals, so an Arabic account met an English exercise under an
 * English tab title. This pins the pass that moved them into the catalog.
 */
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { AnchoredInstructionStudio } from '../../src/components/AnchoredInstructionStudio'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { createAppTranslator } from '@/lib/app-translator'
import { en as en_s4_ar_studios } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('renders the case selector and the panel headings from the Arabic catalog', () => {
  render(<AnchoredInstructionStudio />)

  expect(screen.getByText(s4Ar['s4m.anchored.01'])).toBeTruthy()
  expect(screen.getByText(s4Ar['s4m.anchored.04'])).toBeTruthy()
  expect(screen.getByText(s4Ar['s4m.anchored.05'])).toBeTruthy()
})

it('renders the tab strip accessible name from the Arabic catalog', () => {
  render(<AnchoredInstructionStudio />)

  expect(screen.getByLabelText(s4Ar['s4m.anchored.22'])).toBeTruthy()
})

it('leaves no English panel heading on the first tab', () => {
  const { container } = render(<AnchoredInstructionStudio />)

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

  expect(text).not.toContain(strip(english.t(en_s4_ar_studios['s4m.anchored.02'])))
  expect(text).not.toContain(strip(english.t(en_s4_ar_studios['s4m.anchored.05'])))
})
