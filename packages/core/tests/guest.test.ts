/**
 * @file packages/core/tests/guest.test.ts
 * @description Reading a shared link without leaving anything behind (spec 16.46 PRO-002).
 *
 * The cases follow the rules in order: no sign in for a link that allows guests, nothing cached on
 * exit, no capture, the banner, and the two hour expiry.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import {
  GUEST_SESSION_MS,
  canStartGuest,
  guestBanner,
  guestCanCapture,
  guestClearsOnExit,
  guestExpired,
  startGuest,
} from '../src/privacy/guest'

const en = createTranslator('en')

describe('PRO-002 guest mode', () => {
  it('opens a link that allows guests without a sign in', () => {
    expect(canStartGuest({ allowsGuests: true })).toBe(true)
    expect(canStartGuest({ allowsGuests: false })).toBe(false)
  })

  it('never allows capture', () => {
    expect(guestCanCapture()).toBe(false)
  })

  it('leaves nothing behind on exit', () => {
    expect(guestClearsOnExit()).toBe(true)
  })

  it('expires after two hours', () => {
    expect(GUEST_SESSION_MS).toBe(2 * 60 * 60_000)
    const session = startGuest(1_000)
    expect(guestExpired(session, 1_000 + GUEST_SESSION_MS - 1)).toBe(false)
    expect(guestExpired(session, 1_000 + GUEST_SESSION_MS)).toBe(true)
  })

  it('says it is a guest session', () => {
    expect(guestBanner(en)).toBe('Guest mode. Nothing is saved on this device.')
  })
})
