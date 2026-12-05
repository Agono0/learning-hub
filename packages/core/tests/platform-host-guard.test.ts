import { describe, expect, it } from 'vitest'
import {
  MAX_DECODE_PASSES,
  SECRET_ROUTE_PREFIXES,
  canonicalPath,
  checkRequest,
  hostAllowed,
  isSecretRoute,
  parseHostValue,
  sameOrigin,
  type GuardConfig,
  type GuardRequest,
} from '../src/platform-host-guard'

const config: GuardConfig = {
  allowedHosts: ['study.local', 'lan.local:4317'],
  allowedOrigins: ['https://app.example'],
  extensionIds: [],
}

function request(overrides: Partial<GuardRequest> = {}): GuardRequest {
  return {
    method: 'GET',
    pathname: '/api/decks',
    protocol: 'http:',
    host: '127.0.0.1:4317',
    forwardedHost: null,
    origin: null,
    secFetchSite: null,
    ...overrides,
  }
}

describe('host parsing and allowlist (PLAT-955 rule 1)', () => {
  it('parses name, port, and bracketed IPv6 forms', () => {
    expect(parseHostValue('localhost:3000')).toEqual({ hostname: 'localhost', port: '3000' })
    expect(parseHostValue('study.local')).toEqual({ hostname: 'study.local', port: '' })
    expect(parseHostValue('[::1]:4317')).toEqual({ hostname: '[::1]', port: '4317' })
    expect(parseHostValue('')).toBeNull()
    expect(parseHostValue('::1')).toBeNull()
  })

  it('accepts exactly the three loopback names and pinned allowlist entries', () => {
    for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
      expect(hostAllowed({ hostname, port: '4317' }, config)).toBe(true)
    }
    expect(hostAllowed({ hostname: 'study.local', port: '' }, config)).toBe(true)
    expect(hostAllowed({ hostname: 'lan.local', port: '4317' }, config)).toBe(true)
    expect(hostAllowed({ hostname: 'lan.local', port: '9999' }, config)).toBe(false)
    expect(hostAllowed({ hostname: 'evil.example', port: '' }, config)).toBe(false)
  })
})

describe('secret routes (PLAT-955 rules 3-4)', () => {
  it('matches the prefix exactly and as a segment', () => {
    expect(SECRET_ROUTE_PREFIXES).toContain('/api/focus/bridge')
    expect(isSecretRoute('/api/focus/bridge')).toBe(true)
    expect(isSecretRoute('/api/focus/bridge/pair')).toBe(true)
    expect(isSecretRoute('/api/focus/bridgework')).toBe(false)
  })

  it('refuses encoded and mixed-case spellings', () => {
    expect(isSecretRoute('/api/focus/%62ridge')).toBe(true)
    expect(isSecretRoute('/API/FOCUS/BRIDGE')).toBe(true)
    expect(isSecretRoute('//api//focus//bridge')).toBe(true)
    expect(isSecretRoute('/api/focus/./bridge')).toBe(true)
    expect(canonicalPath('/api//focus/%62ridge')).toBe('/api/focus/bridge')
    expect(MAX_DECODE_PASSES).toBe(3)
  })
})

describe('request verdicts (PLAT-955)', () => {
  it('refuses a foreign host with 421 (rule 1)', () => {
    expect(checkRequest(request({ host: 'attacker.example' }), config)).toEqual({
      ok: false,
      status: 421,
      reason: 'host-not-allowed',
    })
  })

  it('allows a curl-style request with no Origin (rule 6)', () => {
    expect(checkRequest(request(), config)).toEqual({ ok: true })
  })

  it('refuses a foreign Origin on a secret route even with an extension allowlist (rule 3)', () => {
    const withExtensions: GuardConfig = { ...config, extensionIds: ['abcdefghijklmnop'] }
    expect(
      checkRequest(
        request({
          pathname: '/api/focus/bridge',
          origin: 'chrome-extension://abcdefghijklmnop',
        }),
        withExtensions,
      ),
    ).toEqual({ ok: false, status: 403, reason: 'secret-route-origin' })
  })

  it('refuses cross-site fetch metadata on a secret route', () => {
    expect(
      checkRequest(request({ pathname: '/api/focus/bridge', secFetchSite: 'cross-site' }), config),
    ).toEqual({ ok: false, status: 403, reason: 'secret-route-cross-site' })
  })

  it('allows listed origins and unpinned extensions on ordinary routes only', () => {
    expect(checkRequest(request({ origin: 'https://app.example' }), config)).toEqual({ ok: true })
    expect(checkRequest(request({ origin: 'chrome-extension://someunpackedid' }), config)).toEqual({
      ok: true,
    })
    expect(checkRequest(request({ origin: 'https://other.example' }), config)).toEqual({ ok: true })
    expect(
      checkRequest(request({ method: 'POST', origin: 'https://other.example' }), config),
    ).toEqual({ ok: false, status: 403, reason: 'cross-origin-write' })
  })

  it('refuses a null Origin and a malformed same-origin URL', () => {
    expect(checkRequest(request({ origin: 'null' }), config)).toEqual({
      ok: false,
      status: 403,
      reason: 'origin-null',
    })
    expect(
      sameOrigin('http://127.0.0.1:4317/', 'http:', { hostname: '127.0.0.1', port: '4317' }),
    ).toBe(true)
    expect(
      sameOrigin('http://127.0.0.1:4317/api', 'http:', { hostname: '127.0.0.1', port: '4317' }),
    ).toBe(false)
  })

  it('validates a forwarded host as a Host, not as a trusted value (rule 1)', () => {
    expect(checkRequest(request({ forwardedHost: 'evil.example' }), config)).toEqual({
      ok: false,
      status: 421,
      reason: 'forwarded-host-not-allowed',
    })
    expect(checkRequest(request({ forwardedHost: 'study.local' }), config)).toEqual({ ok: true })
  })
})

describe('one guard, the stricter rules (backslash paths and malformed hosts)', () => {
  const cfg: GuardConfig = {
    allowedHosts: [],
    allowedOrigins: ['https://app.example'],
    extensionIds: [],
  }
  const base = {
    method: 'GET',
    pathname: '/x',
    protocol: 'http:',
    forwardedHost: null,
    origin: null,
    secFetchSite: null,
  }

  it.each(['/api/focus\\bridge', '/api\\focus/bridge', '/API\\Focus\\Bridge/x'])(
    'treats the backslash spelling %s as the secret bridge route',
    (path) => {
      expect(isSecretRoute(path)).toBe(true)
      const verdict = checkRequest(
        {
          ...base,
          host: 'localhost:3000',
          pathname: path,
          origin: 'https://app.example',
          method: 'POST',
        },
        { ...cfg, allowedOrigins: [] },
      )
      expect(verdict).toMatchObject({ ok: false, reason: 'secret-route-origin' })
    },
  )

  it.each(['localhost:abc', 'localhost:99999', 'localhost:0x50', ' localhost ', 'localhost\t'])(
    'refuses the malformed host %j with 421',
    (host) => {
      expect(checkRequest({ ...base, host }, cfg)).toMatchObject({ ok: false, status: 421 })
    },
  )
})
