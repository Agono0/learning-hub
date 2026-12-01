/** Ending a session from another surface (spec 08 file 16, AMB-1603). */
import { describe, expect, it } from 'vitest'
import {
  PROPAGATION_SECONDS,
  endSteps,
  lockBypass,
  wrapUpCount,
  wrapUpStoredWithSession,
  wrapUpSurface,
} from '../src/focus/end/end-source'

describe('reaching every surface', () => {
  it('ends everywhere within two seconds', () => {
    expect(PROPAGATION_SECONDS).toBe(2)
  })

  it('takes two steps from the tray and one from the chip', () => {
    expect(endSteps('tray')).toBe(2)
    expect(endSteps('chip')).toBe(1)
    expect(endSteps('mini-window')).toBe(1)
  })

  it('shows the wrap up where the user is, and on the origin device for a second device end', () => {
    expect(wrapUpSurface('chip', true)).toBe('active-window')
    expect(wrapUpSurface('tray', true)).toBe('active-window')
    expect(wrapUpSurface('tray', false)).toBe('notification')
    expect(wrapUpSurface('second-device', true)).toBe('origin-device')
  })
})

describe('once only', () => {
  it('shows one wrap up however many surfaces ended the session', () => {
    expect(wrapUpCount(1)).toBe(1)
    expect(wrapUpCount(2)).toBe(1)
    expect(wrapUpCount(0)).toBe(0)
  })

  it('stores the wrap up with the session so a later open still shows it once', () => {
    expect(wrapUpStoredWithSession()).toBe(true)
  })
})

describe('the lock', () => {
  it('cannot be bypassed from the tray', () => {
    expect(lockBypass('tray', true)).toBe('lock-exit-path')
    expect(lockBypass('tray', false)).toBe('direct')
  })
})
