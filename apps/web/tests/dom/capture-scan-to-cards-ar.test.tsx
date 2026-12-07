/**
 * ScanToCards speaks the reader's language, and its limit badge is a quantity.
 *
 * The panel never called the translator: every word in it was English on the Arabic page, and the
 * sweep that found it counted seven sentences where there were twelve, because its filter wanted
 * two Latin words in a text node. The wiring landed without a test, so nothing held it.
 *
 * Two things are pinned here, and they are different claims:
 *  - every string on the panel comes from the catalog, in Arabic, with no key or English sentence
 *    left on the surface (the `capture.scan.cards.*` lane, both locales);
 *  - the limit badge is written as an ICU number argument (`{max, number}`), so it follows the
 *    stored numerals preference instead of printing a Latin digit into an Arabic sentence.
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as scanAr } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-scan.ar'
import { en as scanEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-scan'
import { ScanToCards } from '../../src/components/capture/ScanToCards'
import { ToastProvider } from '../../src/ui/Toast'

const ARABIC_LIMIT = '١٠'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  window.localStorage.setItem('language.numerals', JSON.stringify('arab'))
  registerCatalog('ar', scanAr)
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
  window.localStorage.removeItem('language.numerals')
})

const panel = () =>
  render(
    <ToastProvider>
      <ScanToCards />
    </ToastProvider>,
  )

it('renders the panel title and its field labels from the Arabic catalog', () => {
  panel()
  expect(screen.getByText(scanAr['capture.scan.cards.title'])).toBeTruthy()
  expect(screen.getByText(scanAr['capture.scan.cards.input'])).toBeTruthy()
  expect(screen.getByText(scanAr['capture.scan.cards.inputHint'])).toBeTruthy()
})

it('leaves no English sentence and no raw key on the panel', () => {
  const { container } = panel()
  // Compared with the bidi isolates stripped: the translator wraps a filled value in U+2068/U+2069.
  const strip = (value: string) => value.replace(/[\u2066-\u2069]/g, '')
  const text = strip(container.textContent ?? '')
  expect(text).not.toContain(strip(scanEn['capture.scan.cards.title']))
  expect(text).not.toContain(strip(scanEn['capture.scan.cards.inputHint']))
  expect(text).not.toMatch(/capture\.scan\.cards\./)
})

it('writes the limit badge as a number argument in the reader digits', () => {
  panel()
  // The catalog string is `حتى {max, number} في الصفحة`: a translator that does not implement the
  // ICU number form leaves the placeholder in the sentence, and one that ignores the numerals
  // preference writes a Latin 10 into an Arabic sentence.
  const badge = screen.getByText(new RegExp(ARABIC_LIMIT))
  expect(badge.textContent ?? '').not.toContain('{max, number}')
  expect(badge.textContent ?? '').not.toMatch(/\b10\b/)
})

it('says nothing looked worth a card when nothing was extracted, not that it was all rejected', () => {
  // #5757: with text but zero extracted candidates, the panel said every candidate had been
  // rejected or accepted - a decision the person never made, about candidates they never saw.
  const { container } = panel()
  const input = container.querySelector('textarea') as HTMLTextAreaElement
  fireEvent.change(input, {
    target: { value: 'The cell is the basic unit of life in every living thing on earth.' },
  })
  expect(screen.getByText(scanAr['capture.scan.cards.noneFound'])).toBeTruthy()
  expect(screen.queryByText(scanAr['capture.scan.cards.emptyAll'])).toBeNull()
  // The empty state still belongs to an empty box.
  fireEvent.change(input, { target: { value: '' } })
  expect(screen.getByText(scanAr['capture.scan.cards.empty'])).toBeTruthy()
})
