/**
 * When the vault locks itself (ENC-1052, ENC-1053): a two minute default from a list of choices, the
 * idle period running from the last input, the background period with its deferral ceiling, the lock
 * clearing the draft's ciphertext then the views then the key, sync surviving a lock, and settings
 * that fall back to the default when a stored value is not one of the choices.
 */
import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_DEFAULT_MS,
  BACKGROUND_DEFERRAL_MS,
  DEFAULT_RELOCK,
  IDLE_CHOICES_MS,
  IDLE_DEFAULT_MS,
  normaliseRelock,
  performLock,
  shouldLockBackground,
  shouldLockIdle,
  syncContinuesDuringLock,
} from '../src/vault/relock'

describe('the idle period', () => {
  it('defaults to two minutes and offers choices from thirty seconds to thirty minutes', () => {
    expect(IDLE_DEFAULT_MS).toBe(120_000)
    expect(DEFAULT_RELOCK.idleMs).toBe(IDLE_DEFAULT_MS)
    expect(IDLE_CHOICES_MS[0]).toBe(30_000)
    expect(IDLE_CHOICES_MS[IDLE_CHOICES_MS.length - 1]).toBe(1_800_000)
  })

  it('locks when the period passes without input', () => {
    expect(shouldLockIdle({ lastInputAt: 0 }, 119_999, IDLE_DEFAULT_MS)).toBe(false)
    expect(shouldLockIdle({ lastInputAt: 0 }, 120_000, IDLE_DEFAULT_MS)).toBe(true)
  })

  it('falls back to the default when a stored value is not a choice', () => {
    expect(normaliseRelock({ idleMs: 7_000 }).idleMs).toBe(IDLE_DEFAULT_MS)
    expect(normaliseRelock({ idleMs: 30_000 }).idleMs).toBe(30_000)
    expect(normaliseRelock(null)).toEqual(DEFAULT_RELOCK)
  })
})

describe('leaving the app', () => {
  it('locks after fifteen seconds by default', () => {
    expect(BACKGROUND_DEFAULT_MS).toBe(15_000)
    expect(shouldLockBackground({ backgroundedAt: 0 }, 14_999, BACKGROUND_DEFAULT_MS)).toBe(false)
    expect(shouldLockBackground({ backgroundedAt: 0 }, 15_000, BACKGROUND_DEFAULT_MS)).toBe(true)
  })

  it('lets a call defer it, but never past two minutes', () => {
    const deferred = { backgroundedAt: 0, deferredUntil: 60_000 }
    expect(shouldLockBackground(deferred, 59_000, BACKGROUND_DEFAULT_MS)).toBe(false)
    expect(shouldLockBackground(deferred, 60_000, BACKGROUND_DEFAULT_MS)).toBe(true)
    const beyond = { backgroundedAt: 0, deferredUntil: 10 * 60_000 }
    expect(shouldLockBackground(beyond, BACKGROUND_DEFERRAL_MS - 1, 15_000)).toBe(false)
    expect(shouldLockBackground(beyond, BACKGROUND_DEFERRAL_MS, 15_000)).toBe(true)
  })

  it('accepts a zero period', () => {
    expect(shouldLockBackground({ backgroundedAt: 0 }, 0, 0)).toBe(true)
    expect(normaliseRelock({ backgroundMs: 0 }).backgroundMs).toBe(0)
  })
})

describe('the lock itself', () => {
  it('saves the draft, clears the views, then clears the key', () => {
    const calls: string[] = []
    const order = performLock({
      saveDraft: () => calls.push('draft'),
      clearViews: () => calls.push('views'),
      clearKey: () => calls.push('key'),
    })
    expect(order).toEqual(['draft', 'views', 'key'])
    expect(calls).toEqual(['draft', 'views', 'key'])
  })

  it('still clears the views before the key when there is no draft', () => {
    expect(performLock({ clearViews: () => undefined, clearKey: () => undefined })).toEqual([
      'views',
      'key',
    ])
  })

  it('lets a sync that needs no plaintext keep running', () => {
    expect(syncContinuesDuringLock()).toBe(true)
  })
})
