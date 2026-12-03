import { isIP } from 'node:net'
import { describe, expect, it } from 'vitest'
import {
  isHostAllowed,
  isIpLiteral,
  parseHost,
  isJsonContentType,
  isLoopbackBind,
  LIVENESS_PATH,
  NATIVE_ORIGINS,
  parseHost,
  readGuardConfig,
  requiresToken,
  SAFE_METHODS,
  tokenMatches,
} from '../src/platform-server/guard'

const empty = readGuardConfig({})

describe('Host header parsing (PLAT-1773)', () => {
  it('accepts a bare authority and lowercases it', () => {
    expect(parseHost('Example.COM:8080')).toEqual({ hostname: 'example.com', port: '8080' })
    expect(parseHost('127.0.0.1:3300')).toEqual({ hostname: '127.0.0.1', port: '3300' })
  })

  it('drops a trailing dot so a rebinding name cannot dodge the match', () => {
    expect(parseHost('example.com.')).toEqual({ hostname: 'example.com', port: '' })
  })

  it('refuses anything that is not a bare authority', () => {
    for (const raw of [
      '',
      '   ',
      'a b',
      'user@host',
      'host/path',
      'host?q=1',
      'host#f',
      'a,b',
      'x'.repeat(256),
    ]) {
      expect(parseHost(raw)).toBeNull()
    }
    expect(parseHost(null)).toBeNull()
    expect(parseHost(undefined)).toBeNull()
  })
})

describe('loopback bind and host allowance (PLAT-1773)', () => {
  it('treats loopback and 127/8 binds as local', () => {
    for (const host of ['127.0.0.1', '127.5.6.7', 'localhost', '::1', '[::1]']) {
      expect(isLoopbackBind(host)).toBe(true)
    }
    for (const host of ['0.0.0.0', '::', '192.168.1.9', 'example.com']) {
      expect(isLoopbackBind(host)).toBe(false)
    }
  })

  it('recognises IP literals, including bracketed IPv6', () => {
    expect(isIpLiteral('192.168.1.9')).toBe(true)
    expect(isIpLiteral('[::1]')).toBe(true)
    expect(isIpLiteral('example.com')).toBe(false)
    expect(isIpLiteral('999.1.1.1')).toBe(false)
  })

  it('serves loopback names and IP literals, and refuses an unconfigured name', () => {
    expect(isHostAllowed({ hostname: 'localhost', port: '3300' }, empty)).toBe(true)
    expect(isHostAllowed({ hostname: '192.168.1.9', port: '3300' }, empty)).toBe(true)
    expect(isHostAllowed({ hostname: 'attacker.test', port: '3300' }, empty)).toBe(false)
  })

  it('serves a configured hostname, and pins the port when the entry names one', () => {
    const pinned = readGuardConfig({ LEARNING_HUB_ALLOWED_HOSTS: 'hub.test:3300, plain.test' })
    expect(isHostAllowed({ hostname: 'hub.test', port: '3300' }, pinned)).toBe(true)
    expect(isHostAllowed({ hostname: 'hub.test', port: '9999' }, pinned)).toBe(false)
    expect(isHostAllowed({ hostname: 'plain.test', port: '9999' }, pinned)).toBe(true)
  })

  it('takes TAURI_DEV_HOST into the allowed hosts', () => {
    const cfg = readGuardConfig({ TAURI_DEV_HOST: 'dev.test' })
    expect(isHostAllowed({ hostname: 'dev.test', port: '1420' }, cfg)).toBe(true)
  })
})

describe('bearer token rules (PLAT-1773)', () => {
  const withToken = readGuardConfig({ LEARNING_HUB_API_TOKEN: '  s3cret  ' })

  it('trims the configured token and compares the Bearer form exactly', () => {
    expect(withToken.token).toBe('s3cret')
    expect(tokenMatches('Bearer s3cret', 's3cret')).toBe(true)
    expect(tokenMatches('Bearer  s3cret', 's3cret')).toBe(false)
    expect(tokenMatches('Bearer s3cret ', 's3cret')).toBe(false)
    expect(tokenMatches('Bearer nope', 's3cret')).toBe(false)
    expect(tokenMatches('Basic s3cret', 's3cret')).toBe(false)
    expect(tokenMatches(null, 's3cret')).toBe(false)
  })

  it('requires a token whenever one is configured, opt-out or not', () => {
    // The opt-out answers the refusal an exposed bind with no token gets; it is not an exemption from
    // a token that is set. The server enforces it this way, and this is the copy that had to move.
    expect(requiresToken(empty)).toBe(false)
    expect(requiresToken(withToken)).toBe(true)
    for (const flag of ['1', 'true', '0', 'yes']) {
      expect(
        requiresToken(
          readGuardConfig({
            LEARNING_HUB_API_TOKEN: 'x',
            LEARNING_HUB_ALLOW_UNAUTHENTICATED: flag,
          }),
        ),
        `ALLOW_UNAUTHENTICATED=${flag}`,
      ).toBe(true)
    }
  })
})

describe("an IP-literal Host, against node's own answer", () => {
  // The server used to answer this with `net.isIP` and this module answers it with a pattern. The
  // server now imports this module, so the pattern is the enforcement: these are the shapes a Host
  // header can actually take, after parseHost has been through the WHATWG URL parser (which
  // canonicalises `[::ffff:127.0.0.1]` to `[::ffff:7f00:1]` and `127.0.0.01` to `127.0.0.1`).
  const hosts = [
    '127.0.0.1',
    '127.0.0.1:3300',
    '127.0.0.01',
    '0.0.0.0',
    '192.168.1.9',
    '255.255.255.255',
    '256.1.1.1',
    '999.1.1.1',
    '1.2.3',
    '1.2.3.4.5',
    '[::1]',
    '[::1]:3300',
    '[::]',
    '[::ffff:127.0.0.1]',
    '[::ffff:7f00:1]',
    '[fe80::1]',
    '[2001:db8::1]',
    'localhost',
    'example.com',
    'hub.test:3300',
    'attacker.test',
    'abc',
  ]

  it('agrees with net.isIP on every host that survives parseHost', () => {
    let compared = 0
    for (const raw of hosts) {
      const host = parseHost(raw)
      if (!host) continue
      compared += 1
      expect(isIpLiteral(host.hostname), raw).toBe(
        isIP(host.hostname.replace(/^\[|\]$/g, '')) !== 0,
      )
    }
    expect(compared, 'the corpus has to reach the check').toBeGreaterThan(10)
  })
})

describe('request-shape constants (PLAT-1773)', () => {
  it('applies the content-type rule to writes only', () => {
    expect(isJsonContentType('application/json')).toBe(true)
    expect(isJsonContentType('application/json; charset=utf-8')).toBe(true)
    expect(isJsonContentType('APPLICATION/JSON')).toBe(true)
    expect(isJsonContentType('text/plain')).toBe(false)
    expect(isJsonContentType(null)).toBe(false)
  })

  it('keeps the safe-method list and liveness path as recorded', () => {
    expect([...SAFE_METHODS]).toEqual(['GET', 'HEAD', 'OPTIONS'])
    expect(LIVENESS_PATH).toBe('/healthz')
  })

  it('trusts the native shell origins', () => {
    expect(NATIVE_ORIGINS).toContain('tauri://localhost')
    expect(NATIVE_ORIGINS.every((o) => o.includes('tauri'))).toBe(true)
  })
})
