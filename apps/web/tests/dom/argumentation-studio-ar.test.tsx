/**
 * The argumentation studio speaks the reader's language.
 *
 * The studio was 686 lines with no translator hook: the CER step headings, the evidence pool, the
 * warrant picker, the rebuttal crucible and the deck panel were English literals, and the page has
 * no test file of its own, so nothing pinned any of it.
 */
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { ArgumentationStudio } from '../../src/components/ArgumentationStudio'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { createAppTranslator } from '@/lib/app-translator'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('renders the focal question and the first CER step heading from the Arabic catalog', () => {
  render(<ArgumentationStudio />)

  expect(screen.getByText(s4Ar['s4m.argumentation.02'])).toBeTruthy()
  expect(screen.getByText(s4Ar['s4m.argumentation.05'])).toBeTruthy()
})

it('renders the tab strip accessible name from the Arabic catalog', () => {
  render(<ArgumentationStudio />)

  expect(screen.getByLabelText(s4Ar['s4m.argumentation.27'])).toBeTruthy()
})

it('leaves no English step heading on the first tab', () => {
  const { container } = render(<ArgumentationStudio />)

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

  expect(text).not.toContain(strip(english.t('s4m.argumentation.02')))
  expect(text).not.toContain(strip(english.t('s4m.argumentation.05')))
})
