import { describe, expect, it } from 'vitest'
import { decideFriction, showsPopup } from '../src/platform-extension-friction'

// `domains` is the allowlist: everything else is blocked while the lock is active.
const lock = { active: true, endsAt: '2026-12-02T01:00:00.000Z', domains: ['wikipedia.org'] }
const now = Date.parse('2026-12-02T00:30:00.000Z')

describe('PLAT-1012 extension friction capture', () => {
  it('acceptance 1: a blocked navigation during a lock is exactly one event', () => {
    const decision = decideFriction(lock, 'https://twitter.com/home', now, 0)
    expect(decision.record).toBe(true)
    expect(decision.payload).toEqual({
      trigger: 'distraction',
      proceeded: false,
      delaySec: 0,
      domain: 'twitter.com',
    })
  })

  it('acceptance 2: navigations outside a lock produce none', () => {
    expect(decideFriction(null, 'https://twitter.com', now, 0).reason).toBe('not-in-session')
    expect(decideFriction({ ...lock, active: false }, 'https://twitter.com', now, 0).reason).toBe(
      'not-in-session',
    )
    expect(
      decideFriction({ ...lock, endsAt: '2026-12-02T00:00:00.000Z' }, 'https://twitter.com', now, 0)
        .reason,
    ).toBe('session-expired')
  })

  it('rule 2: an allowed domain is not a friction event', () => {
    expect(decideFriction(lock, 'https://en.wikipedia.org/wiki/X', now, 0).reason).toBe(
      'domain-not-blocked',
    )
    expect(decideFriction(lock, 'https://wikipedia.org', now, 0).reason).toBe('domain-not-blocked')
  })

  it('rule 2: a subdomain of an allowed domain is allowed, a lookalike is not', () => {
    expect(decideFriction(lock, 'https://de.wikipedia.org', now, 0).reason).toBe(
      'domain-not-blocked',
    )
    expect(decideFriction(lock, 'https://notwikipedia.org', now, 0).record).toBe(true)
  })

  it('rule 2: sub-frames are not blocked loads, and loopback is never recorded', () => {
    expect(decideFriction(lock, 'https://twitter.com', now, 3).reason).toBe('subframe')
    expect(decideFriction(lock, 'http://localhost:3000/x', now, 0).reason).toBe('loopback-page')
    expect(decideFriction(lock, 'chrome-extension://abc/blocked.html', now, 0).reason).toBe(
      'loopback-page',
    )
  })

  it('acceptance 3 / rule 3: the decision is pure and silent', () => {
    expect(showsPopup()).toBe(false)
    // A string that does not parse is invalid-url before its scheme is judged, as the shipped worker does.
    expect(decideFriction(lock, 'http://', now, 0).reason).toBe('invalid-url')
    expect(decideFriction(lock, 'not a url', now, 0).reason).toBe('invalid-url')
  })
})
