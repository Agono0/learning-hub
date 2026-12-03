/**
 * The embed's message channel to its parent page (EMB-003, spec 14.10): the
 * origin check, the throttle, and the exact script that ships.
 */
import { describe, expect, it } from 'vitest'
import {
  EMBED_HEIGHT_MIN_INTERVAL_MS,
  EMBED_MESSAGES,
  embedClientJs,
  isFrameOriginAllowed,
  shouldSendHeight,
} from '../src/forms'

describe('the origin check', () => {
  it('checks the parent origin against the allow-list before acting', () => {
    const settings = { mode: 'restricted' as const, origins: ['https://a.example'] }
    expect(isFrameOriginAllowed('https://a.example', settings)).toBe(true)
    expect(isFrameOriginAllowed('https://evil.example', settings)).toBe(false)
  })

  it('reads "anyone" as anyone over HTTPS, never a wildcard', () => {
    const settings = { mode: 'anyone' as const, origins: [] }
    expect(isFrameOriginAllowed('https://b.example', settings)).toBe(true)
    expect(isFrameOriginAllowed('http://b.example', settings)).toBe(false)
    expect(isFrameOriginAllowed('http://localhost:3000', settings)).toBe(true)
  })

  it('never lets a host that merely ends with the allowed host pass', () => {
    // A suffix or prefix check would wave these through; the comparison is an
    // exact match on the whole origin, so neither a subdomain of the allowed
    // host nor a host that starts with it is allowed.
    const settings = { mode: 'restricted' as const, origins: ['https://a.example'] }
    expect(isFrameOriginAllowed('https://sub.a.example', settings)).toBe(false)
    expect(isFrameOriginAllowed('https://a.example.evil.test', settings)).toBe(false)
    expect(isFrameOriginAllowed('https://a.example:8443', settings)).toBe(false)
  })

  it('stops answering on the next load after an origin is removed', () => {
    // Rule 8: the check reads the stored list on every load, so a removed
    // origin simply fails the check.
    const settings = { mode: 'restricted' as const, origins: [] }
    expect(isFrameOriginAllowed('https://a.example', settings)).toBe(false)
  })
})

describe('the height throttle', () => {
  it('lets the first message through and holds the storm back', () => {
    expect(shouldSendHeight(1000, 0)).toBe(true)
    expect(shouldSendHeight(1000, 1000 - EMBED_HEIGHT_MIN_INTERVAL_MS + 1)).toBe(false)
    expect(shouldSendHeight(1000, 1000 - EMBED_HEIGHT_MIN_INTERVAL_MS)).toBe(true)
  })
})

describe('the client script that ships', () => {
  const js = embedClientJs()

  it('sends only the two defined kinds, and targetOrigin is never a wildcard', () => {
    // Rule 1: height and submitted, nothing else.
    expect(js).toContain(`'${EMBED_MESSAGES.height}'`)
    expect(js).toContain(`'${EMBED_MESSAGES.submitted}'`)
    const postedKinds = [...js.matchAll(/post\('([^']+)'/g)].map((m) => m[1])
    expect(postedKinds.sort()).toEqual([EMBED_MESSAGES.height, EMBED_MESSAGES.submitted].sort())
    // Rule 6: no postMessage with '*'.
    expect(js).not.toMatch(/postMessage\([^)]*'\*'/)
    // Rule 2: the receiving side acts on the validated event.origin, never on
    // document.referrer, and the match is exact, not a prefix or suffix test.
    expect(js).toContain('allowed(event.origin)')
    expect(js).not.toContain('document.referrer')
    expect(js).not.toMatch(/endsWith|startsWith/)
    // Rule 4: no field value, answer, id or token is ever read or sent.
    expect(js).not.toMatch(/answer|respondent|token|field/i)
  })

  it('acts on the hello kind only, after checking the origin', () => {
    expect(js).toContain(`'${EMBED_MESSAGES.hello}'`)
    // The origin check runs before the parent is trusted.
    expect(js.indexOf('allowed(event.origin)')).toBeLessThan(js.indexOf('parent = event.origin'))
    // The throttle is baked in.
    expect(js).toContain(String(EMBED_HEIGHT_MIN_INTERVAL_MS))
  })

  it('is syntactically valid JavaScript', () => {
    // new Function parses without executing.
    expect(() => new Function(js)).not.toThrow()
  })
})
