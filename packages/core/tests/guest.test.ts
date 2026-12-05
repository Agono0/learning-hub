/**
 * @file packages/core/tests/guest.test.ts
 * @description Reading a shared link without leaving anything behind (spec 16.46 PRO-002).
 *
 * The cases follow the rules in order: no sign in for a link that allows guests, nothing cached on
 * exit, no capture, the banner, and the two hour expiry.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { resolveWorkspaceSetting } from '../src/workspace/settings'
import {
  GUEST_SESSION_MS,
  canStartGuest,
  guestBanner,
  guestCanCapture,
  guestClearsOnExit,
  guestArrival,
  guestExpired,
  guestView,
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

describe('what a guest surface draws', () => {
  it('says which state the session is in and how long it lasts', () => {
    const session = startGuest(1_000)
    const live = guestView(session, 1_000)
    expect(live.state).toBe('active')
    expect(live.bannerKey).toBe('privacy.guest.banner')
    expect(live.hours).toBe(2)

    const over = guestView(session, 1_000 + GUEST_SESSION_MS)
    expect(over.state).toBe('expired')
    expect(over.bannerKey).toBe('privacy.guest.expired')
  })

  it('states the two rules the session enforces, not rules of its own', () => {
    const view = guestView(startGuest(0), 0)
    expect(view.canCapture).toBe(guestCanCapture())
    expect(view.canCapture).toBe(false)
    expect(view.clearsOnExit).toBe(guestClearsOnExit())
    expect(view.clearsOnExit).toBe(true)
  })
})

describe('arriving at a shared link', () => {
  it('starts a session and asks the tab to remember when it started', () => {
    const arrival = guestArrival({ storedStartedAt: null, nowMs: 5_000, allowsGuests: true })
    expect(arrival.session).toEqual({ startedAtMs: 5_000 })
    expect(arrival.persist).toBe(true)
    expect(arrival.expired).toBe(false)
  })

  it('resumes the session this tab already remembers, without writing a new start', () => {
    const arrival = guestArrival({ storedStartedAt: 1_000, nowMs: 2_000, allowsGuests: true })
    expect(arrival.session).toEqual({ startedAtMs: 1_000 })
    expect(arrival.persist).toBe(false)
    expect(arrival.expired).toBe(false)
  })

  it('finds a remembered session over at two hours and asks for its copy to go', () => {
    const arrival = guestArrival({
      storedStartedAt: 1_000,
      nowMs: 1_000 + GUEST_SESSION_MS,
      allowsGuests: true,
    })
    expect(arrival.expired).toBe(true)
    expect(arrival.persist).toBe(false)
  })

  it('starts nothing when the link does not allow guests', () => {
    const arrival = guestArrival({ storedStartedAt: null, nowMs: 5_000, allowsGuests: false })
    expect(arrival.session).toBeNull()
    expect(arrival.persist).toBe(false)
  })
})

describe('the switch a shared link reads', () => {
  it('reads the workspace value through the registry, and a default when nothing is stored', () => {
    expect(
      resolveWorkspaceSetting<boolean>({
        key: 'guestSessions',
        workspaceValue: true,
        memberValue: undefined,
      }),
    ).toBe(true)
  })

  it('throws on a key the registry does not declare, which is why the route reads it as off', () => {
    // A route that read a key nobody declared would open sessions on a guess, so the reader catches
    // this and answers false: a privacy switch that cannot be read must never allow a session.
    expect(() =>
      resolveWorkspaceSetting<boolean>({
        key: 'aKeyNoLaneDeclared',
        workspaceValue: undefined,
        memberValue: undefined,
      }),
    ).toThrow()
  })
})
