/**
 * The component shape of the one translator factory. A number written into a message follows the
 * stored numerals preference, in a plain message and in a plural alike, and changing the
 * preference re-renders a mounted consumer. Latin is the default and is what an Arabic user sees
 * unless they chose otherwise in settings.
 */
import React from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useAppTranslator } from '../../src/lib/use-app-translator'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { writeStoredSetting } from '../../src/lib/settings-store'

function Probe({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  return (
    <p data-testid="out">
      {t('nearby.held.waiting', { count: 11 })} | {t('nearby.devices.lastResult', { count: 1290 })}
    </p>
  )
}

// An interpolated number is bidi-isolated in Arabic (LAN-003); the marks are invisible, so the
// sentence is read through stripIsolates, as tests/dashboard-ar-i18n.test.ts does.
const text = () => stripIsolates(screen.getByTestId('out').textContent ?? '')

describe('useAppTranslator', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  it('writes Latin digits in Arabic by default, in a plural and in a plain message', () => {
    render(<Probe locale="ar" />)
    const out = text()
    // The digits, in both a plural and a plain message - that is this case's question. The Arabic
    // sentence around them belongs to the catalog and is asserted only as far as "it is the Arabic
    // copy and not a key": spelling the whole sentence out made this case fail on a corrected plural
    // (`many` at 1290 mod 100 = 90 renders `تغييرًا`) that has nothing to do with numerals.
    expect(out).toContain('11')
    expect(out).toContain('1290')
    expect(out).not.toMatch(/[٠-٩]/)
    expect(out).toContain('بانتظار')
    expect(out).not.toContain('nearby.')
  })

  it('writes Arabic-Indic digits only when the stored setting says so, in both kinds of message', () => {
    writeStoredSetting('language.numerals', 'arab')
    render(<Probe locale="ar" />)
    const out = text()
    expect(out).toContain('١١')
    expect(out).toContain('١٢٩٠')
    expect(out).not.toMatch(/[0-9]/)
    expect(out).not.toContain('nearby.')
  })

  it('re-renders a mounted component when the preference changes', async () => {
    render(<Probe locale="ar" />)
    expect(text()).toContain('11')
    await act(async () => {
      writeStoredSetting('language.numerals', 'arab')
    })
    expect(text()).toContain('١١')
    expect(text()).not.toMatch(/[0-9]/)
    await act(async () => {
      writeStoredSetting('language.numerals', 'latn')
    })
    expect(text()).toContain('11')
    expect(text()).not.toMatch(/[٠-٩]/)
  })

  it('follows the stored locale when none is passed', () => {
    writeStoredSetting('language.locale', 'ar')
    render(<Probe />)
    expect(text()).toContain('بانتظار')
  })
})
