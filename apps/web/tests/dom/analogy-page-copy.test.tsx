/**
 * The analogy page explains itself in the reader's language.
 *
 * The page already pulled the translator in for its title and the three banner headings, but the
 * subtitle, the three banner paragraphs and the citation badges were English literals, so an
 * Arabic frame carried an English paragraph under an Arabic heading. The paragraphs also had
 * markdown backticks in them, which React prints as literal characters.
 */
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import AnalogyPage from '../../app/analogy/page'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('renders the subtitle and banner paragraphs from the Arabic catalog', () => {
  render(<AnalogyPage />)

  expect(screen.getByText(s4Ar['s4m.analogy.07'])).toBeTruthy()
  expect(screen.getByText(s4Ar['s4m.analogy.08'])).toBeTruthy()
  expect(screen.getByText(s4Ar['s4m.analogy.09'])).toBeTruthy()
  expect(screen.getByText(s4Ar['s4m.analogy.10'])).toBeTruthy()
})

it('does not print markdown backticks in the relational-predicate sentence', () => {
  render(<AnalogyPage />)

  expect(screen.queryByText(/CAUSE/, { exact: false })).toBeTruthy()
  expect(document.body.textContent ?? '').not.toContain(String.fromCharCode(96))
})
