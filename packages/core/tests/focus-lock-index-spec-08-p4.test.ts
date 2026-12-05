/** Spec 08 ambient focus, part 4: focus-lock domain logic (focus-lock/index.ts) for pages 391 and 392. */
import { describe, expect, expectTypeOf, it } from 'vitest'
import { COOLDOWN_SECONDS, exitGate, isDomainAllowed, normalizeDomain, type ExitGateResult } from '../src/focus-lock/index'

describe('site allowlist (focus-lock/index.ts)', () => {
  it('strips scheme, www, port, path and query from a typed address (index.ts:47-72)', () => {
    expect(normalizeDomain('https://www.YouTube.com:443/watch?v=1')).toBe('youtube.com')
  })

  it('strips leading and trailing dots from a pasted entry (index.ts:70-75)', () => {
    expect(normalizeDomain('.reddit.com.')).toBe('reddit.com')
  })

  it('matches an exact host or a dot-bounded subdomain, not a look-alike (index.ts:80-105)', () => {
    expect(isDomainAllowed('youtube.com', ['youtube.com'])).toBe(true)
    expect(isDomainAllowed('m.youtube.com', ['youtube.com'])).toBe(true)
    expect(isDomainAllowed('notyoutube.com', ['youtube.com'])).toBe(false)
    expect(isDomainAllowed('youtube.com.evil.net', ['youtube.com'])).toBe(false)
  })

  it('always allows loopback, including the IPv6 loopback, by trace of normalizeDomain (index.ts:47-105)', () => {
    expect(isDomainAllowed('localhost', [])).toBe(true)
    expect(isDomainAllowed('127.0.0.1', [])).toBe(true)
    expect(isDomainAllowed('::1', [])).toBe(true)
    expect(isDomainAllowed('a.localhost', [])).toBe(true)
  })

  it('leaves a star in an entry, so a wildcard entry matches no host (index.ts:98-101)', () => {
    expect(isDomainAllowed('a.reddit.com', ['*.reddit.com'])).toBe(false)
  })
})

describe('early exit cooldown (focus-lock/index.ts exitGate)', () => {
  const now = new Date('2026-12-05T10:00:00.000Z')
  const lockedUntil = new Date(now.getTime() + 60 * 60 * 1000).toISOString()

  it('is locked with no exit requested', () => {
    const r: ExitGateResult = exitGate({ lockedUntil }, now)
    expect(r.state).toBe('locked')
    expectTypeOf(r.remainingCooldownSec).toEqualTypeOf<number>()
  })

  it('holds the cooldown for the full wait after a request (index.ts:263-300)', () => {
    const r = exitGate({ lockedUntil, exitRequestedAt: now.toISOString() }, now)
    expect(r.state).toBe('cooldown')
    expect(r.remainingCooldownSec).toBe(COOLDOWN_SECONDS)
  })

  it('allows the confirm only once the cooldown has passed', () => {
    const at = new Date(now.getTime() + COOLDOWN_SECONDS * 1000)
    expect(exitGate({ lockedUntil, exitRequestedAt: now.toISOString() }, at).state).toBe('can_confirm')
  })

  it('ends a lock that is past its end time or ended early', () => {
    expect(exitGate({ lockedUntil, endedEarly: true }, now).state).toBe('ended')
    expect(exitGate({ lockedUntil }, new Date(lockedUntil)).state).toBe('ended')
  })
})

// Spec pages 391 and 392: the rules not built or not run. Listed so the census sees the page; no claim is made by these.
describe('spec pages 391 and 392 (todo)', () => {
  describe("391-the-site-allowlist-during-a-max-focus-lock.md", () => {
    it.todo("AMB-39100 [x] An address typed with a path, a port or a protocol")
    it.todo("AMB-39101 [ ] The loopback address ::1")
    it.todo("AMB-39102 [x] A subdomain and a look-alike host")
    it.todo("AMB-39103 [ ] A wildcard typed into an entry")
    it.todo("AMB-39104 [ ] Limits of the site allowlist")
  })

  describe("392-the-early-exit-and-the-extension-of-a-max-focus-lock.md", () => {
    it.todo("AMB-39200 [x] A reflection checked at the door and not in the repo")
    it.todo("AMB-39201 [x] The cooldown that cannot be skipped")
    it.todo("AMB-39202 [x] Changing your mind during the wait")
    it.todo("AMB-39203 [x] Adding time to a lock")
    it.todo("AMB-39204 [x] Limits of the early exit and extension")
  })
})

