/**
 * The app lock setting (LKS-001, TMP-004).
 *
 * What matters here: the lock is off until the person turns it on, the choice is stored for this
 * device, the notes the rules attach appear only when they apply, and while the build cannot show
 * a lock screen the panel says so rather than implying the app is locked.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { AppLockPanel } from '../../src/components/AppLockPanel'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('AppLockPanel', () => {
  it('starts off, with no rules and no enforcement notice', () => {
    render(<AppLockPanel locale="en" />)
    expect((screen.getByLabelText(en('privacy.lock.delayLabel')) as HTMLSelectElement).value).toBe(
      'off',
    )
    expect(screen.queryByTestId('app-lock-rules')).toBeNull()
    expect(screen.queryByText(en('privacy.lock.notEnforced'))).toBeNull()
  })

  it('stores the choice for this device and then states what follows and what is not enforced', () => {
    render(<AppLockPanel locale="en" />)
    fireEvent.change(screen.getByLabelText(en('privacy.lock.delayLabel')), {
      target: { value: '5m' },
    })
    expect(JSON.parse(window.localStorage.getItem('privacy.lock.delay') ?? 'null')).toBe('5m')
    expect(screen.getByText(en('privacy.lock.promptNote'))).toBeTruthy()
    expect(screen.getByText(en('privacy.lock.hiddenNote'))).toBeTruthy()
    expect(screen.getByText(en('privacy.lock.keepsRunning'))).toBeTruthy()
    expect(screen.getByText(en('privacy.lock.notEnforced'))).toBeTruthy()
    expect(screen.getByText(en('privacy.lock.delay.5m', { minutes: 5 }))).toBeTruthy()
  })

  it('explains that "never" still locks, just not on a timer', () => {
    render(<AppLockPanel locale="en" />)
    fireEvent.change(screen.getByLabelText(en('privacy.lock.delayLabel')), {
      target: { value: 'never' },
    })
    expect(screen.getByText(en('privacy.lock.neverNote'))).toBeTruthy()
  })

  it('reads in Arabic, right to left', () => {
    render(<AppLockPanel locale="ar" />)
    expect(screen.getByTestId('app-lock').getAttribute('dir')).toBe('rtl')
    expect(screen.getByRole('heading', { name: ar('privacy.lock.title') })).toBeTruthy()
    expect(ar('privacy.lock.notEnforced')).not.toBe('privacy.lock.notEnforced')
  })
})
