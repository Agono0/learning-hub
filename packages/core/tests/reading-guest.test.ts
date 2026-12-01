import { describe, expect, it } from 'vitest'
import {
  GUEST_ARTIFACTS,
  bannerKey,
  guestSession,
  mayOpen,
  mayWrite,
  onSignOut,
  signInCopyKey,
} from '../src/reading/guest'

const guest = guestSession()
const account = { kind: 'account' as const }

describe('guest reading (RDX-008)', () => {
  it('a guest opens device files and shared links, not account-only items', () => {
    expect(mayOpen(guest, 'device')).toBe(true)
    expect(mayOpen(guest, 'link')).toBe(true)
    expect(mayOpen(guest, 'accountOnly')).toBe(false)
    expect(mayOpen(account, 'accountOnly')).toBe(true)
  })

  it('a guest writes no position, statistics, annotations or cards', () => {
    for (const kind of ['position', 'statistics', 'annotation', 'card'] as const) {
      expect(mayWrite(guest, kind), kind).toBe(false)
      expect(mayWrite(account, kind), kind).toBe(true)
    }
  })

  it('signing out clears the downloads and cached images, with a progress line', () => {
    const result = onSignOut(guest)
    expect(result.cleared).toEqual([...GUEST_ARTIFACTS])
    expect(result.cleared).toContain('downloads')
    expect(result.progressKey).toBe('l6.guest.clearing')
    expect(onSignOut(account).cleared).toEqual([])
  })

  it('the sign-in screen states the rule', () => {
    expect(signInCopyKey()).toBe('l6.guest.signInNote')
    expect(bannerKey()).toBe('l6.guest.banner')
  })
})
