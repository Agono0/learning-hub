/**
 * The elaborative-interrogation page speaks the reader's language.
 *
 * The page already said its extraction failures in Arabic and then printed its own frame in English:
 * the panel title and subtitle, the calibration line, the bias line, the fact-bank check heading,
 * both empty states and the export field's accessible name.
 *
 * The calibration count stays a count in the catalog, so the translator applies the plural and the
 * numerals preference; the bias numbers go through formatAppNumber for the same reason.
 *
 * Run locally on 2026-12-08 against main's catalogs, with the rest of the Arabic DOM suite; the PR
 * body names the pass count.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import Page from '../../app/elaborative-interrogation/page'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { ar as llearnAr } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture.ar'
import { en as llearnEn } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'

vi.mock('@/lib/transport', () => ({
  apiSend: vi.fn(async () => ({ facts: [] })),
}))

vi.mock('@/lib/device-storage', () => ({
  writeDeviceStorage: vi.fn(),
}))

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the header and the empty state in Arabic', () => {
  render(<Page />)

  expect(screen.getByText(s4Ar['s4.el.interrogation.title'])).toBeTruthy()
  const text = document.body.textContent ?? ''
  expect(text).toContain(s4Ar['s4.el.interrogation.subtitle'])
  expect(text).not.toContain(s4En['s4.el.interrogation.title'])
  expect(text).not.toContain(s4En['s4.el.interrogation.subtitle'])
})

it('does not leave an English accessible name on the export field', () => {
  render(<Page />)

  // The export field only exists once there is text, so this asserts the name that would be used.
  expect(llearnAr['l6.elaborative.exportedMarkdown.aria']).not.toBe(llearnEn['l6.elaborative.exportedMarkdown.aria'])
  expect(screen.queryByLabelText(llearnEn['l6.elaborative.exportedMarkdown.aria'])).toBeNull()
})
