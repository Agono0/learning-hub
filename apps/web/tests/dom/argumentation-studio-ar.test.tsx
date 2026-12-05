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
  render(<ArgumentationStudio />)

  expect(screen.queryByText('Claim Articulation (McNeill CER Step 1)')).toBeNull()
  expect(screen.queryByText('Focal Scientific Question')).toBeNull()
})
