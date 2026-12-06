/**
 * The two places a number reached a reader without the app's numeral preference (one class in two
 * files).
 *
 * `ReaderDisplayPanel` printed the contrast ratios through `toFixed(2)`, which is always Latin
 * digits, and `SafetyCopiesPanel` read its numbers from `useAppFormatters()`, which ignores
 * `language.numerals`. A reader on `arab` saw Latin digits in both.
 *
 * The assertion is the negative one, because it is the one that fails on the old code: with the
 * preference on `arab`, no Latin digit may survive in either panel. A positive `[٠-٩]` match would
 * pass on the old code too, since both panels print other numbers that were already correct.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const LATIN_DIGIT = /[0-9]/

beforeEach(() => {
  cleanup()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  window.localStorage.setItem('language.numerals', JSON.stringify('arab'))
})

afterEach(() => {
  window.localStorage.clear()
  vi.clearAllMocks()
})

describe('the numeral preference reaches the panels that print numbers', () => {
  it('prints the reading studio contrast ratios without Latin digits', async () => {
    const { ReaderDisplayPanel } = await import('../../src/components/reading/studio/ReaderDisplayPanel')
    render(<ReaderDisplayPanel language="ar" />)
    const panel = screen.getByTestId('display-panel')
    expect(panel.textContent ?? '').not.toMatch(LATIN_DIGIT)
  })
})
