/**
 * The reciprocal teaching studio speaks the reader's language.
 *
 * The studio was 743 lines with no translator hook and no test file: the role picker, the stem
 * library, the misconception panel, the dialogue arena and the deck panel were English literals.
 */
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { ReciprocalTeachingStudio } from '../../src/components/ReciprocalTeachingStudio'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('renders the causal thesis and the role picker from the Arabic catalog', () => {
  render(<ReciprocalTeachingStudio />)

  expect(screen.getByText(s4Ar['s4m.reciprocal.02'])).toBeTruthy()
  expect(screen.getByText(s4Ar['s4m.reciprocal.04'])).toBeTruthy()
})

it('renders the tab strip accessible name from the Arabic catalog', () => {
  render(<ReciprocalTeachingStudio />)

  expect(screen.getByLabelText(s4Ar['s4m.reciprocal.26'])).toBeTruthy()
})

it('leaves no English role heading on the first tab', () => {
  render(<ReciprocalTeachingStudio />)

  expect(screen.queryByText('Select Your Reciprocal Role')).toBeNull()
  expect(screen.queryByText('Core Causal Thesis')).toBeNull()
})
