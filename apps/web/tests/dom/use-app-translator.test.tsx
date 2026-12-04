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
    expect(text()).toBe('بانتظار 11 عنصرٍ | 1290 تغيير في آخر مزامنة')
  })

  it('writes Arabic-Indic digits only when the stored setting says so, in both kinds of message', () => {
    writeStoredSetting('language.numerals', 'arab')
    render(<Probe locale="ar" />)
    expect(text()).toBe('بانتظار ١١ عنصرٍ | ١٢٩٠ تغيير في آخر مزامنة')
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
