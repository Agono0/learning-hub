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

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('renders the studio title and the first step heading from the Arabic catalog', () => {
  render(<InquiryStudio />)

  expect(screen.getByText(s4Ar['s4m.inquiry.01'])).toBeTruthy()
  expect(screen.getByText(s4Ar['s4m.inquiry.04'])).toBeTruthy()
})

it('renders the tab strip accessible name from the Arabic catalog', () => {
  render(<InquiryStudio />)

  expect(screen.getByLabelText(s4Ar['s4m.inquiry.29'])).toBeTruthy()
})

it('leaves no English step heading on the first tab', () => {
  render(<InquiryStudio />)

  expect(screen.queryByText('Step 1: Hypothesis Space Search (Klahr & Dunbar 1988)')).toBeNull()
  expect(screen.queryByText('Guiding Empirical Research Question:')).toBeNull()
})
