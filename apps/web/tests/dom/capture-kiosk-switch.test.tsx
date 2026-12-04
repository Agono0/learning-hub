/**
 * The kiosk switch and the guest destination rule (CAP-36 gaps, CAP-34, spec 17.06 CAP-007).
 *
 * A kiosk session used to be a flag nothing could set from outside the console. The launch address
 * `?kiosk=1` now sets it for the tab, `?kiosk=0` ends it, and `sessionKind()` reads it. A guest is
 * offered no deck: `offeredDecks` asks `guestDestinations`, and an account or kiosk keeps the list.
 */
import { afterEach, describe, expect, it } from 'vitest'
import {
  KIOSK_KEY,
  applyKioskLaunch,
  offeredDecks,
  sessionKind,
  setKioskSession,
} from '../../src/lib/capture-session'

afterEach(() => {
  window.sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('the kiosk launch switch', () => {
  it('turns the tab into a kiosk session from the address, and off again', () => {
    expect(applyKioskLaunch('?kiosk=1')).toBe(true)
    expect(window.sessionStorage.getItem(KIOSK_KEY)).toBe('1')
    expect(applyKioskLaunch('?kiosk=0')).toBe(false)
    expect(window.sessionStorage.getItem(KIOSK_KEY)).toBeNull()
  })

  it('leaves the tab alone when the address says nothing, or says something else', () => {
    setKioskSession(true)
    expect(applyKioskLaunch('')).toBeNull()
    expect(applyKioskLaunch('?kiosk=yes')).toBeNull()
    expect(window.sessionStorage.getItem(KIOSK_KEY)).toBe('1')
  })

  it('makes sessionKind answer kiosk for a tab opened with ?kiosk=1', () => {
    window.history.replaceState(null, '', '/capture/share?kiosk=1')
    expect(sessionKind()).toBe('kiosk')
    window.history.replaceState(null, '', '/capture/share')
    expect(sessionKind()).toBe('kiosk')
  })
})

describe('destinations a session is offered', () => {
  const decks = [
    { id: 1, name: 'Biology' },
    { id: 'b', name: 'Law' },
  ]

  it('offers a guest no deck, because a deck belongs to the account', () => {
    expect(offeredDecks('guest', decks)).toEqual([])
  })

  it('leaves an account and a kiosk the whole list', () => {
    expect(offeredDecks('account', decks)).toEqual(decks)
    expect(offeredDecks('kiosk', decks)).toEqual(decks)
  })
})
