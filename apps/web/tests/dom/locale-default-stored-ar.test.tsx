/**
 * A component whose `locale` prop is optional follows the stored language when the prop is left out.
 *
 * `useAppTranslator` resolves `active = locale ?? storedLocale`. Nine call sites wrote
 * `useAppTranslator(locale ?? 'en')` instead, which turns "no prop" into "English" before the hook
 * can read the stored preference, so an Arabic reader met English words on a page that had a
 * translator in scope the whole time. The fix is `locale ?? undefined`: omit the argument and the
 * hook answers the stored locale, exactly as it does for a caller that never had a fallback.
 *
 * The assertion is on the Arabic value and against the English one, so it fails on an English
 * render rather than on a missing key: a raw key would satisfy "not the English sentence" only by
 * accident, and `grantPanel.empty` renders from the lane in both languages.
 */
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { AccessGrantList } from '../../src/components/access/AccessGrantPanel'
import { ar as libraryAr } from '@learning-hub/core/i18n/catalogs/lanes/s6ad-library-copy.ar'
import { en as libraryEn } from '@learning-hub/core/i18n/catalogs/lanes/s6ad-library-copy'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('renders the empty state from the Arabic catalog with no locale prop', () => {
  render(<AccessGrantList grants={[]} />)

  expect(screen.getByText(libraryAr['grantPanel.empty'])).toBeTruthy()
  expect(screen.getByText(libraryAr['grantPanel.emptyBody'])).toBeTruthy()
})

it('does not render the English value of the same keys', () => {
  const { container } = render(<AccessGrantList grants={[]} />)
  const text = container.textContent ?? ''

  expect(text).not.toContain(libraryEn['grantPanel.empty'])
  expect(text).not.toContain(libraryEn['grantPanel.emptyBody'])
})
