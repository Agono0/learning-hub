import { describe, expect, it } from 'vitest'

import {
  DEFAULT_HOST,
  DEFAULT_PORT,
  ServerConfigError,
  baseUrl,
  isLoopback,
  parsePort,
  resolveHost,
  resolveServerConfig,
} from '../src/platform-server/config-policy'
import {
  LIVENESS_PATH,
  NATIVE_ORIGINS,
  checkRequest,
  hostAllowed,
  isJsonContentType,
  isLoopbackBind,
  isLivenessProbe,
  parseHost,
  readGuardConfig,
  tokenMatches,
  type GuardConfig,
  type GuardRequest,
} from '../src/platform-server/guard-policy'

describe('server config: port', () => {
  it('defaults to 3300 when the variable is absent or empty', () => {
    expect(parsePort(undefined)).toEqual({ port: DEFAULT_PORT, source: 'default' })
    expect(parsePort('')).toEqual({ port: DEFAULT_PORT, source: 'default' })
    expect(parsePort('   ')).toEqual({ port: DEFAULT_PORT, source: 'default' })
  })

  it('takes a decimal port from the environment', () => {
    expect(parsePort('4000')).toEqual({ port: 4000, source: 'env' })
    expect(parsePort(' 4000 ')).toEqual({ port: 4000, source: 'env' })
  })

  it('refuses a value that is not a number instead of falling back', () => {
    expect(() => parsePort('abc')).toThrow(ServerConfigError)
    expect(() => parsePort('80.5')).toThrow(/not a number/)
  })

  it('refuses a port outside the range and names the value', () => {
    expect(() => parsePort('0')).toThrow(/1\.\.65535/)
    expect(() => parsePort('65536')).toThrow(/1\.\.65535/)
    try {
      parsePort('99999')
    } catch (error) {
      expect((error as ServerConfigError).field).toBe('port')
      expect((error as ServerConfigError).value).toBe('99999')
    }
  })
})

describe('server config: host precedence', () => {
  it('prefers the flag to the environment', () => {
    expect(resolveHost({ hostFlag: '0.0.0.0', hostEnv: '192.168.1.5' })).toEqual({
      host: '0.0.0.0',
      source: 'flag',
    })
  })

  it('uses the environment when no flag was given', () => {
    expect(resolveHost({ hostEnv: '192.168.1.5' })).toEqual({ host: '192.168.1.5', source: 'env' })
  })

  it('falls back to loopback', () => {
    expect(resolveHost({})).toEqual({ host: DEFAULT_HOST, source: 'default' })
  })

  it('treats an empty flag or empty variable as absent', () => {
    expect(resolveHost({ hostFlag: '', hostEnv: '10.0.0.2' })).toEqual({
      host: '10.0.0.2',
      source: 'env',
    })
    expect(resolveHost({ hostFlag: '  ', hostEnv: '  ' })).toEqual({
      host: DEFAULT_HOST,
      source: 'default',
    })
  })
})

describe('server config: what the result means', () => {
  it('knows the loopback names, including the bracketed v6 form', () => {
    expect(isLoopback('127.0.0.1')).toBe(true)
    expect(isLoopback('LOCALHOST')).toBe(true)
    expect(isLoopback('::1')).toBe(true)
    expect(isLoopback('[::1]')).toBe(true)
    expect(isLoopback('0.0.0.0')).toBe(false)
  })

  it('is not exposed on the default bind and says nothing about widening', () => {
    const config = resolveServerConfig({ portEnv: '3300' })
    expect(config.exposed).toBe(false)
    expect(config.warnings).toEqual([])
    expect(config.hostSource).toBe('default')
  })

  it("warns once, in the user's terms, when the bind is widened", () => {
    const config = resolveServerConfig({ hostFlag: '0.0.0.0', portEnv: '3300' })
    expect(config.exposed).toBe(true)
    expect(config.warnings).toHaveLength(1)
    expect(config.warnings[0]).toMatch(/no authentication/)
  })

  it('also warns when the port came from the default', () => {
    const config = resolveServerConfig({})
    expect(config.warnings).toHaveLength(1)
    expect(config.warnings[0]).toContain(String(DEFAULT_PORT))
  })

  it('builds a url a user can paste, bracketing a bare v6 address', () => {
    expect(baseUrl({ host: '127.0.0.1', port: 3300 })).toBe('http://127.0.0.1:3300')
    expect(baseUrl({ host: '::1', port: 3300 })).toBe('http://[::1]:3300')
    expect(baseUrl({ host: '[::1]', port: 3300 })).toBe('http://[::1]:3300')
  })
})

const baseConfig: GuardConfig = {
  allowedHosts: [],
  allowedOrigins: [],
  extensionIds: [],
}

function request(overrides: Partial<GuardRequest> = {}): GuardRequest {
  return {
    method: 'GET',
    url: '/api/state',
    host: '127.0.0.1:3300',
    origin: null,
    secFetchSite: null,
    authorization: null,
    ...overrides,
  }
}

describe('guard: host parsing', () => {
  it('parses a bare authority and keeps the port', () => {
    expect(parseHost('127.0.0.1:3300')).toEqual({ hostname: '127.0.0.1', port: '3300' })
    expect(parseHost('Example.COM.')).toEqual({ hostname: 'example.com', port: '' })
  })

  it('refuses anything that is not a bare authority', () => {
    expect(parseHost('user@host')).toBeNull()
    expect(parseHost('host/path')).toBeNull()
    expect(parseHost('host?q=1')).toBeNull()
    expect(parseHost('a b')).toBeNull()
    expect(parseHost('a,b')).toBeNull()
    expect(parseHost('')).toBeNull()
    expect(parseHost(null)).toBeNull()
  })

  it('refuses a Host longer than the ceiling', () => {
    expect(parseHost(`${'a'.repeat(256)}`)).toBeNull()
  })
})

describe('guard: which hosts are served', () => {
  it('serves loopback names', () => {
    for (const name of ['localhost', '127.0.0.1', '[::1]']) {
      expect(hostAllowed({ hostname: name, port: '' }, baseConfig)).toBe(true)
    }
  })

  it('serves an IP literal, which cannot be a rebinding name', () => {
    expect(hostAllowed({ hostname: '192.168.1.20', port: '' }, baseConfig)).toBe(true)
    expect(hostAllowed({ hostname: '::1', port: '' }, baseConfig)).toBe(true)
    expect(hostAllowed({ hostname: 'fe80::1', port: '' }, baseConfig)).toBe(true)
  })

  it('refuses a hostname nobody configured', () => {
    expect(hostAllowed({ hostname: 'attacker.example', port: '' }, baseConfig)).toBe(false)
  })

  it('serves a configured hostname, and pins the port when the entry names one', () => {
    const config = { ...baseConfig, allowedHosts: ['hub.local', 'pinned.local:3300'] }
    expect(hostAllowed({ hostname: 'hub.local', port: '8080' }, config)).toBe(true)
    expect(hostAllowed({ hostname: 'pinned.local', port: '3300' }, config)).toBe(true)
    expect(hostAllowed({ hostname: 'pinned.local', port: '8080' }, config)).toBe(false)
  })
})

describe('guard: content types', () => {
  it('accepts json and the +json family, with parameters', () => {
    expect(isJsonContentType('application/json')).toBe(true)
    expect(isJsonContentType('application/json; charset=utf-8')).toBe(true)
    expect(isJsonContentType('application/vnd.api+json')).toBe(true)
    expect(isJsonContentType(' APPLICATION/JSON ')).toBe(true)
  })

  it('refuses what a cross-site form would send', () => {
    expect(isJsonContentType('text/plain')).toBe(false)
    expect(isJsonContentType('application/x-www-form-urlencoded')).toBe(false)
    expect(isJsonContentType(null)).toBe(false)
    expect(isJsonContentType(undefined)).toBe(false)
  })
})

describe('guard: the bearer token', () => {
  it('accepts the exact token in either case of the scheme', () => {
    expect(tokenMatches('Bearer s3cret', 's3cret')).toBe(true)
    expect(tokenMatches('bearer s3cret', 's3cret')).toBe(true)
  })

  it('refuses a different token, a different length, or no header', () => {
    expect(tokenMatches('Bearer other', 's3cret')).toBe(false)
    expect(tokenMatches('Bearer s3cre', 's3cret')).toBe(false)
    expect(tokenMatches('Bearer s3cret ', 's3cret')).toBe(false)
    expect(tokenMatches(null, 's3cret')).toBe(false)
    expect(tokenMatches('s3cret', 's3cret')).toBe(false)
  })
})

describe('guard: reading the configuration', () => {
  it('splits lists, trims them, and drops empties', () => {
    const config = readGuardConfig({
      LEARNING_HUB_ALLOWED_HOSTS: ' a.local , ,b.local',
      LEARNING_HUB_ALLOWED_ORIGINS: 'http://a.local:5173,http://b.local:5173',
      LEARNING_HUB_EXTENSION_IDS: 'abc, def',
    })
    expect(config.allowedHosts).toEqual(['a.local', 'b.local'])
    expect(config.allowedOrigins).toEqual(['http://a.local:5173', 'http://b.local:5173'])
    expect(config.extensionIds).toEqual(['abc', 'def'])
  })

  it('merges TAURI_DEV_HOST into the served hosts', () => {
    expect(readGuardConfig({ TAURI_DEV_HOST: 'tauri.local' }).allowedHosts).toEqual(['tauri.local'])
  })

  it('treats an empty or blank token as no token', () => {
    expect(readGuardConfig({}).token).toBeUndefined()
    expect(readGuardConfig({ LEARNING_HUB_API_TOKEN: '   ' }).token).toBeUndefined()
    expect(readGuardConfig({ LEARNING_HUB_API_TOKEN: ' t ' }).token).toBe('t')
  })

  it('reads the opt-out flags as 1 or true only', () => {
    expect(readGuardConfig({ LEARNING_HUB_ALLOW_UNAUTHENTICATED: '1' }).allowUnauthenticated).toBe(
      true,
    )
    expect(
      readGuardConfig({ LEARNING_HUB_ALLOW_UNAUTHENTICATED: 'TRUE' }).allowUnauthenticated,
    ).toBe(true)
    expect(
      readGuardConfig({ LEARNING_HUB_ALLOW_UNAUTHENTICATED: 'yes' }).allowUnauthenticated,
    ).toBe(false)
    expect(
      readGuardConfig({ LEARNING_HUB_ALLOW_ANY_CONTENT_TYPE: 'true' }).allowAnyContentType,
    ).toBe(true)
  })

  it('treats loopback binds as private, including the 127/8 range', () => {
    expect(isLoopbackBind('127.0.0.1')).toBe(true)
    expect(isLoopbackBind('127.1.2.3')).toBe(true)
    expect(isLoopbackBind('::1')).toBe(true)
    expect(isLoopbackBind('[::1]')).toBe(true)
    expect(isLoopbackBind('0.0.0.0')).toBe(false)
    expect(isLoopbackBind('192.168.1.5')).toBe(false)
  })
})

describe('guard: the decision, in the middleware order', () => {
  it('refuses an unparseable or unserved host with 421 before anything else', () => {
    expect(checkRequest(request({ host: 'attacker.example' }), baseConfig)).toEqual({
      ok: false,
      status: 421,
      reason: 'host-not-allowed',
    })
    expect(checkRequest(request({ host: null }), baseConfig)).toEqual({
      ok: false,
      status: 421,
      reason: 'host-not-allowed',
    })
  })

  it('lets the liveness probe through with no token, but only from a served host', () => {
    const exposed = { ...baseConfig, exposed: true }
    expect(checkRequest(request({ url: LIVENESS_PATH }), exposed)).toEqual({ ok: true })
    expect(checkRequest(request({ url: `${LIVENESS_PATH}?probe=1` }), exposed)).toEqual({
      ok: true,
    })
    expect(checkRequest(request({ url: LIVENESS_PATH, host: 'evil.example' }), exposed)).toEqual({
      ok: false,
      status: 421,
      reason: 'host-not-allowed',
    })
    expect(checkRequest(request({ url: LIVENESS_PATH, method: 'POST' }), exposed)).toEqual({
      ok: false,
      status: 401,
      reason: 'token-not-configured',
    })
  })

  it('refuses everything on an exposed bind with no token', () => {
    expect(checkRequest(request(), { ...baseConfig, exposed: true })).toEqual({
      ok: false,
      status: 401,
      reason: 'token-not-configured',
    })
  })

  it('honours the unauthenticated opt-out on an exposed bind', () => {
    expect(
      checkRequest(request(), {
        ...baseConfig,
        exposed: true,
        allowUnauthenticated: true,
      }),
    ).toEqual({ ok: true })
  })

  it('demands the token for every request when one is configured, browsers included', () => {
    const config = { ...baseConfig, token: 's3cret' }
    expect(checkRequest(request(), config)).toEqual({
      ok: false,
      status: 401,
      reason: 'token-required',
    })
    expect(checkRequest(request({ authorization: 'Bearer wrong' }), config)).toEqual({
      ok: false,
      status: 401,
      reason: 'token-required',
    })
    expect(checkRequest(request({ authorization: 'Bearer s3cret' }), config)).toEqual({ ok: true })
  })

  it('refuses a non-JSON body on a write with 415', () => {
    const write = request({ method: 'POST', hasBody: true, contentType: 'text/plain' })
    expect(checkRequest(write, baseConfig)).toEqual({
      ok: false,
      status: 415,
      reason: 'json-required',
    })
    expect(checkRequest({ ...write, contentType: 'application/json' }, baseConfig)).toEqual({
      ok: true,
    })
    expect(checkRequest(write, { ...baseConfig, allowAnyContentType: true })).toEqual({ ok: true })
    expect(checkRequest({ ...write, hasBody: false }, baseConfig)).toEqual({ ok: true })
  })

  it('does not apply the body rule to a safe method', () => {
    expect(
      checkRequest(
        {
          method: 'GET',
          host: '127.0.0.1',
          origin: null,
          secFetchSite: null,
          authorization: null,
          hasBody: true,
          contentType: 'text/plain',
        },
        baseConfig,
      ),
    ).toEqual({ ok: true })
  })

  it('refuses a cross-site write even with no Origin', () => {
    expect(
      checkRequest(
        request({
          method: 'POST',
          secFetchSite: 'cross-site',
          contentType: 'application/json',
          hasBody: true,
        }),
        baseConfig,
      ),
    ).toEqual({ ok: false, status: 403, reason: 'cross-site-write' })
  })

  it('refuses the literal null origin', () => {
    expect(checkRequest(request({ origin: 'null' }), baseConfig)).toEqual({
      ok: false,
      status: 403,
      reason: 'origin-null',
    })
  })

  it('allows a same-origin write', () => {
    expect(
      checkRequest(
        request({
          method: 'POST',
          origin: 'http://127.0.0.1:3300',
          contentType: 'application/json',
          hasBody: true,
        }),
        baseConfig,
      ),
    ).toEqual({ ok: true })
  })

  it('allows the native shell origins', () => {
    for (const origin of NATIVE_ORIGINS) {
      expect(
        checkRequest(
          request({ method: 'POST', origin, contentType: 'application/json', hasBody: true }),
          baseConfig,
        ),
      ).toEqual({ ok: true })
    }
  })

  it('allows a configured origin', () => {
    const config = { ...baseConfig, allowedOrigins: ['http://localhost:5173'] }
    expect(
      checkRequest(
        request({
          method: 'POST',
          origin: 'http://localhost:5173',
          contentType: 'application/json',
          hasBody: true,
        }),
        config,
      ),
    ).toEqual({ ok: true })
  })

  it('accepts any extension origin when no IDs are configured, and only listed IDs otherwise', () => {
    const any = checkRequest(request({ origin: 'chrome-extension://abcdef' }), baseConfig)
    expect(any).toEqual({ ok: true })
    const listed = { ...baseConfig, extensionIds: ['abcdef'] }
    expect(checkRequest(request({ origin: 'chrome-extension://abcdef' }), listed)).toEqual({
      ok: true,
    })
    // A listed-ID check only gates the write path: an unlisted extension can still
    // read, exactly as any other unlisted cross-origin caller can, because the
    // browser withholds the response without CORS headers.
    expect(
      checkRequest(
        request({
          method: 'POST',
          origin: 'chrome-extension://zzzzzz',
          hasBody: true,
          contentType: 'application/json',
        }),
        listed,
      ),
    ).toEqual({ ok: false, status: 403, reason: 'cross-origin-write' })
  })

  it('lets an unlisted cross-origin caller read but not write', () => {
    expect(checkRequest(request({ origin: 'https://elsewhere.example' }), baseConfig)).toEqual({
      ok: true,
    })
    expect(
      checkRequest(
        request({
          method: 'PUT',
          origin: 'https://elsewhere.example',
          contentType: 'application/json',
          hasBody: true,
        }),
        baseConfig,
      ),
    ).toEqual({ ok: false, status: 403, reason: 'cross-origin-write' })
  })

  it('treats a request with no Origin as a non-browser client and lets it read', () => {
    expect(checkRequest(request({ origin: null }), baseConfig)).toEqual({ ok: true })
  })

  it('recognises the probe by exact method and path only', () => {
    expect(isLivenessProbe({ method: 'GET', url: LIVENESS_PATH } as GuardRequest)).toBe(true)
    expect(isLivenessProbe({ method: 'GET', url: `${LIVENESS_PATH}/x` } as GuardRequest)).toBe(
      false,
    )
    expect(isLivenessProbe({ method: 'HEAD', url: LIVENESS_PATH } as GuardRequest)).toBe(false)
  })
})
