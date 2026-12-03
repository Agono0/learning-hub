import { describe, expect, it } from 'vitest'
import {
  BADGE_STATES,
  GET_BODY_CAP_BYTES,
  HEAD_TIMEOUT_MS,
  LINK_STATES,
  PRODUCT_HEADER,
  RECHECK_DAYS,
  checkHeaders,
  decideUrl,
  displayHost,
  dueForCheck,
  isLinkState,
  isPrivateHost,
  linkStateLabelKey,
  linkStateLabelKeys,
  mayStartCheck,
  nextRequest,
  redirectCrossesHost,
  showsBadge,
} from '../src/links/external-check'

const DAY = 86_400_000

describe('external link decisions', () => {
  it('allows http and https and refuses anything else', () => {
    expect(decideUrl('https://example.com/a').allowed).toBe(true)
    expect(decideUrl('http://example.com/a').allowed).toBe(true)
    expect(decideUrl('ftp://example.com/a').reason).toBe('scheme')
    expect(decideUrl('javascript:alert(1)').reason).toBe('scheme')
  })

  it('refuses loopback and private addresses', () => {
    expect(decideUrl('http://localhost:3000/x').reason).toBe('loopback')
    expect(decideUrl('http://127.0.0.1/x').reason).toBe('loopback')
    expect(decideUrl('http://10.1.2.3/x').reason).toBe('private')
    expect(decideUrl('http://192.168.0.5/x').reason).toBe('private')
    expect(decideUrl('http://169.254.169.254/latest').reason).toBe('private')
    expect(decideUrl('http://[::1]/x').reason).toBe('loopback')
    expect(decideUrl('http://printer.local/x').reason).toBe('private')
  })

  it('recognises private hosts directly', () => {
    expect(isPrivateHost('172.16.0.1')).toBe(true)
    expect(isPrivateHost('172.32.0.1')).toBe(false)
    expect(isPrivateHost('example.com')).toBe(false)
  })

  it('refuses a malformed address', () => {
    expect(decideUrl('not a url').reason).toBe('malformed')
  })

  it('normalizes the address it will check', () => {
    const decision = decideUrl('https://Example.COM:443/Path?q=1#section')
    expect(decision.url).toBe('https://example.com/Path?q=1')
    expect(decision.host).toBe('example.com')
  })

  it('checks a unique address at most once every 14 days', () => {
    const now = 1_000 * DAY
    expect(dueForCheck(null, now)).toBe(true)
    expect(dueForCheck(now - (RECHECK_DAYS - 1) * DAY, now)).toBe(false)
    expect(dueForCheck(now - RECHECK_DAYS * DAY, now)).toBe(true)
    expect(dueForCheck(now + DAY, now)).toBe(true)
  })

  it('asks for HEAD first, then a capped GET, then nothing', () => {
    expect(nextRequest('none')).toEqual({
      method: 'HEAD',
      timeoutMs: HEAD_TIMEOUT_MS,
      bodyCapBytes: null,
    })
    expect(nextRequest('refused')).toEqual({
      method: 'GET',
      timeoutMs: HEAD_TIMEOUT_MS,
      bodyCapBytes: GET_BODY_CAP_BYTES,
    })
    expect(nextRequest('ok')).toBe(null)
  })

  it('keeps the states closed', () => {
    expect([...LINK_STATES]).toEqual(['ok', 'redirect', 'not found', 'error', 'timeout', 'blocked'])
    expect(isLinkState('timeout')).toBe(true)
    expect(isLinkState('gone')).toBe(false)
  })

  it('shows a badge only for the states a reader must know about', () => {
    expect(showsBadge('not found')).toBe(true)
    expect(showsBadge('error')).toBe(true)
    expect(showsBadge('redirect')).toBe(true)
    expect(showsBadge('ok')).toBe(false)
    expect(showsBadge('blocked')).toBe(false)
    expect([...BADGE_STATES]).toEqual(['redirect', 'not found', 'error'])
  })

  it('flags a redirect that lands on another host', () => {
    expect(redirectCrossesHost('https://a.example/x', 'https://b.example/y')).toBe(true)
    expect(redirectCrossesHost('https://a.example/x', 'https://a.example/y')).toBe(false)
  })

  it('enforces the workspace and per host rate', () => {
    const now = 10_000
    const five = [0, 1, 2, 3, 4].map((i) => ({ host: `h${i}.example`, at: now - i * 10 }))
    expect(mayStartCheck(five, 'new.example', now)).toEqual({
      allowed: false,
      reason: 'workspace-rate',
    })
    const one = [{ host: 'a.example', at: now - 10 }]
    expect(mayStartCheck(one, 'a.example', now)).toEqual({ allowed: false, reason: 'host-rate' })
    expect(mayStartCheck(one, 'b.example', now)).toEqual({ allowed: true, reason: null })
    const old = [{ host: 'a.example', at: now - 2_000 }]
    expect(mayStartCheck(old, 'a.example', now)).toEqual({ allowed: true, reason: null })
  })

  it('sends a fixed product name and no cookies', () => {
    expect(checkHeaders()).toEqual({ 'user-agent': PRODUCT_HEADER, accept: '*/*' })
    expect(Object.keys(checkHeaders())).not.toContain('cookie')
  })

  it('names a label key for every state', () => {
    expect(linkStateLabelKey('not found')).toBe('external.state.not-found')
    expect(linkStateLabelKeys()).toEqual([
      'external.state.ok',
      'external.state.redirect',
      'external.state.not-found',
      'external.state.error',
      'external.state.timeout',
      'external.state.blocked',
      'external.checkedAt',
    ])
  })

  it('keeps punycode in the address and decodes the host for display', () => {
    expect(displayHost('https://xn--mgbh0fb.example/x')).toBe('xn--mgbh0fb.example')
  })
})
