/**
 * @file packages/core/tests/privacy-lock.test.ts
 * @description The app lock and how long it waits (spec 16.28 LKS-001 and 16.59 TMP-004).
 *
 * The spec names one test file for two modules (`tests/lock.test.ts` under both entries); this file
 * covers the single owner both entries now point at. The cases follow the rules in order: off until
 * chosen, the delays, the note on "never", the platform prompt with the passcode fallback, the hidden
 * switcher preview, what keeps running while locked, and a draft that survives.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import {
  DEFAULT_LOCK_DELAY,
  LOCK_DELAYS,
  LOCK_SETTING_SCOPE,
  authRoute,
  continuesWhileLocked,
  delayNote,
  isLockEnabled,
  lockDelayMs,
  lockState,
} from '../src/privacy/lock'

const MINUTE = 60_000
const en = createTranslator('en')
const ar = createTranslator('ar')

describe('LKS-001 and TMP-004 the app lock', () => {
  it('is off until the reader turns it on', () => {
    expect(DEFAULT_LOCK_DELAY).toBe('off')
    expect(isLockEnabled('off')).toBe(false)
    expect(lockState('off', 60 * MINUTE).locked).toBe(false)
  })

  it('offers the delays in the order the setting shows them', () => {
    expect(LOCK_DELAYS).toEqual(['off', 'immediately', '1m', '5m', '15m', 'never'])
    expect(lockDelayMs('immediately')).toBe(0)
    expect(lockDelayMs('1m')).toBe(MINUTE)
    expect(lockDelayMs('5m')).toBe(5 * MINUTE)
    expect(lockDelayMs('15m')).toBe(15 * MINUTE)
    expect(lockDelayMs('never')).toBeNull()
    expect(lockDelayMs('off')).toBeNull()
  })

  it('locks once the app has been in the background long enough', () => {
    expect(lockState('5m', 5 * MINUTE - 1).locked).toBe(false)
    expect(lockState('5m', 5 * MINUTE).locked).toBe(true)
    expect(lockState('immediately', 0).locked).toBe(true)
    expect(lockState('never', 600 * MINUTE).locked).toBe(false)
  })

  it('explains what "never" means, and nothing else', () => {
    expect(delayNote('never', en)).toBe('The app stays unlocked until you close it.')
    expect(delayNote('never', ar)).toBe('يبقى التطبيق غير مقفل حتى تغلقه.')
    expect(delayNote('5m', en)).toBeNull()
    expect(delayNote('off', en)).toBeNull()
  })

  it('asks the platform for authentication and never for a PIN of its own', () => {
    expect(authRoute('off')).toEqual({ prompt: 'none', onFailure: 'none' })
    expect(authRoute('immediately')).toEqual({ prompt: 'platform', onFailure: 'platform_passcode' })
    expect(authRoute('never')).toEqual({ prompt: 'platform', onFailure: 'platform_passcode' })
  })

  it('hides the content in the switcher while locked', () => {
    expect(lockState('1m', MINUTE).hideInSwitcher).toBe(true)
    expect(lockState('1m', 1_000).hideInSwitcher).toBe(false)
  })

  it('keeps audio, reminders and a study timer running while locked', () => {
    expect(continuesWhileLocked('audio')).toBe(true)
    expect(continuesWhileLocked('reminder')).toBe(true)
    expect(continuesWhileLocked('study_timer')).toBe(true)
    expect(continuesWhileLocked('other')).toBe(false)
  })

  it('never costs the reader a draft', () => {
    expect(lockState('immediately', 0, { hasDraft: true }).keepDraft).toBe(true)
    expect(lockState('off', 0, { hasDraft: true }).keepDraft).toBe(true)
    expect(lockState('5m', 0, { hasDraft: false }).keepDraft).toBe(false)
  })

  it('stores the choice on this device, not on the account', () => {
    expect(LOCK_SETTING_SCOPE).toBe('device')
  })
})
