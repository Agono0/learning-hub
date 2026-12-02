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
  decideGuard,
  defaultGuardPolicy,
  hostnameOf,
  originHostname,
  type GuardPolicy,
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

describe('guard policy: name matching', () => {
  it('ignores the port on a host header', () => {
    expect(hostnameOf('127.0.0.1:3300')).toBe('127.0.0.1')
    expect(hostnameOf('LocalHost:8080')).toBe('localhost')
  })

  it('keeps a bracketed v6 host intact', () => {
    expect(hostnameOf('[::1]:3300')).toBe('[::1]')
  })

  it('reads the host out of an origin', () => {
    expect(originHostname('http://localhost:5173')).toBe('localhost')
    expect(originHostname('https://evil.example/path')).toBe('evil.example')
    expect(originHostname('null')).toBeUndefined()
    expect(originHostname('not a url')).toBeUndefined()
  })
})

describe('guard policy: the decision', () => {
  const policy: GuardPolicy = {
    allowedHosts: ['127.0.0.1', 'localhost'],
    allowedOrigins: ['http://localhost:5173'],
    bearerToken: 's3cret',
  }

  it('allows a same-origin read from a served host', () => {
    expect(decideGuard({ method: 'GET', host: '127.0.0.1:3300' }, policy)).toEqual({ allow: true })
  })

  it('refuses a host the server does not serve, which is the rebinding case', () => {
    const verdict = decideGuard({ method: 'GET', host: 'attacker.example' }, policy)
    expect(verdict.allow).toBe(false)
    if (!verdict.allow) expect(verdict.reason).toBe('host-not-allowed')
  })

  it('refuses a cross-origin write from an origin it does not allow', () => {
    const verdict = decideGuard(
      { method: 'POST', host: '127.0.0.1', origin: 'https://evil.example' },
      policy,
    )
    expect(verdict.allow).toBe(false)
    if (!verdict.allow) {
      expect(verdict.reason).toBe('origin-not-allowed')
      expect(verdict.status).toBe(403)
    }
  })

  it('allows a cross-origin write from an allowed origin', () => {
    expect(
      decideGuard({ method: 'POST', host: 'localhost', origin: 'http://localhost:5173' }, policy),
    ).toEqual({ allow: true })
  })

  it('does not apply the origin rule to a read', () => {
    expect(
      decideGuard({ method: 'GET', host: 'localhost', origin: 'https://evil.example' }, policy),
    ).toEqual({ allow: true })
  })

  it('requires a token from a write that sent no origin', () => {
    const verdict = decideGuard({ method: 'POST', host: 'localhost' }, policy)
    expect(verdict.allow).toBe(false)
    if (!verdict.allow) expect(verdict.reason).toBe('token-required')
  })

  it('refuses the wrong token and allows the right one', () => {
    const wrong = decideGuard(
      { method: 'POST', host: 'localhost', authorization: 'Bearer nope' },
      policy,
    )
    expect(wrong.allow).toBe(false)
    if (!wrong.allow) expect(wrong.reason).toBe('token-invalid')
    expect(
      decideGuard({ method: 'POST', host: 'localhost', authorization: 'Bearer s3cret' }, policy),
    ).toEqual({ allow: true })
  })

  it('does not demand a token for a same-origin read, which browsers send with no Origin', () => {
    expect(decideGuard({ method: 'GET', host: 'localhost:3300' }, policy)).toEqual({ allow: true })
    expect(decideGuard({ method: 'HEAD', host: 'localhost' }, policy)).toEqual({ allow: true })
  })

  it('does demand one when the request named no Host at all', () => {
    const verdict = decideGuard({ method: 'GET' }, policy)
    expect(verdict.allow).toBe(false)
    if (!verdict.allow) expect(verdict.reason).toBe('token-required')
  })

  it('accepts a lowercase scheme, which some clients send', () => {
    expect(
      decideGuard({ method: 'POST', host: 'localhost', authorization: 'bearer s3cret' }, policy),
    ).toEqual({ allow: true })
  })

  it('has no token tier when none is configured', () => {
    const open = { ...policy, bearerToken: undefined }
    expect(decideGuard({ method: 'GET', host: 'localhost' }, open)).toEqual({ allow: true })
  })

  it('starts from a loopback policy that allows no cross-origin caller', () => {
    const initial = defaultGuardPolicy()
    expect(initial.allowedHosts).toContain('127.0.0.1')
    expect(initial.allowedOrigins).toEqual([])
    expect(
      decideGuard({ method: 'POST', host: 'localhost', origin: 'http://localhost:5173' }, initial)
        .allow,
    ).toBe(false)
  })

  it('lets a caller name its own write methods', () => {
    const readOnlyPolicy = { ...policy, writeMethods: ['GET'] }
    expect(
      decideGuard(
        {
          method: 'GET',
          host: 'localhost',
          origin: 'https://evil.example',
          authorization: 'Bearer s3cret',
        },
        readOnlyPolicy,
      ).allow,
    ).toBe(false)
  })
})
