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
  render(<AnchoredInstructionStudio />)

  expect(screen.queryByText('Authentic Problem Macrocontext (CTGV 1990)')).toBeNull()
  expect(screen.queryByText('Embedded Clues Ledger')).toBeNull()
})
