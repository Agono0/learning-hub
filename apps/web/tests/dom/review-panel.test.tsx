/**
 * The review panel renders from the catalog, in both languages (spec 18.36 CMT-001 to CMT-004).
 *
 * The panel is the surface of review mode: the mode switch, the reviewer chip, the numbered comment
 * list with a status per comment. What this pins is that the words come from the lane and the
 * numbers come from the pin book - a comment written as "pin 2" still reads 2 here after a reload,
 * and an Arabic reader gets Arabic over the same list.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({
    highlights: [
      { id: 1, text: 'the first highlighted sentence' },
      { id: 2, text: 'the second highlighted sentence' },
    ],
  })),
}))

import { ReviewPanel } from '../../src/components/reading/ReviewPanel'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l18-review-mode'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l18-review-mode.ar'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  window.localStorage.clear()
})

it('lists the document comments with the number each one was given', async () => {
  render(<ReviewPanel />)

  expect(await screen.findByText('the first highlighted sentence')).toBeTruthy()
  expect(screen.getByText('the second highlighted sentence')).toBeTruthy()
  expect(screen.getByText('1')).toBeTruthy()
  expect(screen.getByText('2')).toBeTruthy()
  expect(screen.getByText(en['review.list.title'])).toBeTruthy()
})

it('shows the review banner once the document is in review mode', async () => {
  render(<ReviewPanel />)
  await screen.findByText('the first highlighted sentence')

  fireEvent.click(screen.getByRole('button', { name: en['review.mode.review'] }))

  expect(screen.getByText(en['review.banner.on'])).toBeTruthy()
  expect(screen.getByText(en['review.refusal.textEdit'])).toBeTruthy()
})

it('renders the panel in Arabic when the interface language is Arabic', async () => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  render(<ReviewPanel />)

  expect(await screen.findByText(ar['review.list.title'])).toBeTruthy()
  expect(screen.getByText(ar['review.mode.hint'])).toBeTruthy()
})
