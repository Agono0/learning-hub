/**
 * PLAT-1030 — bounded outbound fetch. Scheme and destination are decided before a request is made,
 * redirects are bounded like direct calls, and every call carries a timeout.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  BLOCKED_HOST_SUFFIXES,
  admitRedirect,
  admitUrl,
  allowsUntimedFetch,
  capReached,
  checksResolvedAddress,
  isLocalName,
} from '../src/platform-bounded-fetch'

const shipped = readFileSync(
  new URL('../../../apps/web/src/server/bounded-fetch.ts', import.meta.url),
  'utf8',
)

describe('scheme admission (rule 1)', () => {
  it('admits https and refuses http unless the caller allows it', () => {
    expect(admitUrl('https://example.com/x').ok).toBe(true)
    expect(admitUrl('http://example.com/x')).toEqual({ ok: false, reason: 'scheme' })
    expect(admitUrl('http://example.com/x', true).ok).toBe(true)
  })

  it('refuses every other scheme', () => {
    for (const raw of ['file:///etc/passwd', 'ftp://example.com/a', 'data:text/plain,hi']) {
      expect(admitUrl(raw)).toEqual({ ok: false, reason: 'scheme' })
    }
  })

  it('refuses an unparseable URL', () => {
    expect(admitUrl('not a url')).toEqual({ ok: false, reason: 'invalid' })
  })
})

describe('destination admission (rule 1)', () => {
  it('refuses loopback, private and local names', () => {
    for (const raw of [
      'https://127.0.0.1/x',
      'https://10.0.0.5/x',
      'https://[::1]/x',
      'https://[::ffff:127.0.0.1]/x',
      'https://localhost/x',
      'https://printer.local/x',
    ]) {
      expect(admitUrl(raw)).toEqual({ ok: false, reason: 'private-host' })
    }
  })

  it('admits a public host', () => {
    expect(admitUrl('https://example.com/x').ok).toBe(true)
  })
})

describe('local name suffixes come from the shipped list', () => {
  it('is the same set the web module blocks', () => {
    const block = /const BLOCKED_NAME_SUFFIXES = \[([\s\S]*?)\]/.exec(shipped)?.[1]
    expect(block).toBeTruthy()
    const parsed = [...(block as string).matchAll(/'([^']+)'/g)].map((m) => m[1] as string)
    expect(parsed).toEqual([...BLOCKED_HOST_SUFFIXES])
  })

  it('treats bare localhost as a local name too', () => {
    expect(isLocalName('LOCALHOST')).toBe(true)
    expect(isLocalName('example.com')).toBe(false)
  })
})

describe('redirects are bounded like direct calls (rule 3)', () => {
  it('resolves a relative location against the base', () => {
    const result = admitRedirect('/next', 'https://example.com/a')
    expect(result.ok && result.url.href).toBe('https://example.com/next')
  })

  it('refuses a redirect into a private destination', () => {
    // https on purpose: the scheme layer must not be what refuses it, the address layer must be.
    expect(admitRedirect('https://169.254.169.254/latest', 'https://example.com/')).toEqual({
      ok: false,
      reason: 'private-host',
    })
  })

  it('refuses a downgrade to http', () => {
    expect(admitRedirect('http://example.com/', 'https://example.com/')).toEqual({
      ok: false,
      reason: 'scheme',
    })
  })
})

describe('caps and timeouts (rules 2 and 4)', () => {
  it('stops exactly at the cap', () => {
    expect(capReached(99, 100)).toBe(false)
    expect(capReached(100, 100)).toBe(true)
    expect(capReached(101, 100)).toBe(true)
  })

  it('has no untimed mode and checks the address it connects to', () => {
    expect(allowsUntimedFetch()).toBe(false)
    expect(checksResolvedAddress()).toBe(true)
  })
})
