/**
 * PLAT-1043 — the server host guard. The secret prefixes are read from the shipped guard module,
 * and the decisions are exercised directly.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  SECRET_ROUTE_PREFIXES,
  canonicalPath,
  checkRequest,
  isLoopbackHost,
  isSecretRoute,
  parseHost,
  readGuardConfig,
} from './contracts/platform-host-guard'

const guard = readFileSync(
  new URL('../../../apps/web/src/lib/host-guard.ts', import.meta.url),
  'utf8',
)

const config = readGuardConfig({
  LH_ALLOWED_HOSTS: 'app.example.com,Local.Example.com',
  LH_ALLOWED_ORIGINS: 'https://app.example.com',
  LH_EXTENSION_IDS: 'abcdef',
})

describe('the secret prefixes are the shipped ones', () => {
  it('parsed from the guard source', () => {
    const block =
      /export const SECRET_ROUTE_PREFIXES = \[([^\]]*)\] as const/.exec(guard)?.[1] ?? ''
    const shipped = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1] as string)
    expect(shipped.length).toBeGreaterThan(0)
    expect([...SECRET_ROUTE_PREFIXES]).toEqual(shipped)
  })
})

describe('parseHost normalizes before comparison (rule 3)', () => {
  it('case and port do not change the host', () => {
    expect(parseHost('App.Example.COM:3000')).toEqual({ host: 'app.example.com', port: '3000' })
    expect(parseHost('app.example.com')).toEqual({ host: 'app.example.com', port: null })
    expect(parseHost('app.example.com:3000')?.host).toBe(parseHost('APP.example.com')?.host)
  })

  it('rejects what is not a host', () => {
    for (const raw of [null, '', 'user@host', 'a b', 'host/path', '::1::2', 'host:abc']) {
      expect(parseHost(raw)).toBeNull()
    }
  })

  it('handles a bracketed v6 literal', () => {
    expect(parseHost('[::1]:3000')).toEqual({ host: '::1', port: '3000' })
  })
})

describe('secret routes are classified exhaustively (rule 2)', () => {
  it('matches the prefix and its children only', () => {
    const secret = SECRET_ROUTE_PREFIXES[0] as string
    expect(isSecretRoute(secret)).toBe(true)
    expect(isSecretRoute(`${secret}/token`)).toBe(true)
    expect(isSecretRoute(`${secret}x`)).toBe(false)
    expect(isSecretRoute('/api/focus')).toBe(false)
  })

  it('canonicalizes before matching', () => {
    expect(canonicalPath('//api//focus/bridge/?x=1')).toBe('/api/focus/bridge')
    expect(isSecretRoute('//api//focus/bridge/')).toBe(true)
  })
})

describe('the guard refuses what is not allowlisted (rule 1)', () => {
  it('refuses an unknown host with 421', () => {
    const verdict = checkRequest({ host: 'evil.example', pathname: '/api/x' }, config)
    expect(verdict).toEqual({ ok: false, status: 421, reason: 'host-not-allowed' })
  })

  it('admits an allowlisted host, case and port included', () => {
    expect(checkRequest({ host: 'LOCAL.example.com:443', pathname: '/api/x' }, config)).toEqual({
      ok: true,
    })
  })

  it('refuses a bad origin with 403', () => {
    const verdict = checkRequest(
      { host: 'app.example.com', origin: 'https://evil.example', pathname: '/api/x' },
      config,
    )
    expect(verdict).toEqual({ ok: false, status: 403, reason: 'origin-not-allowed' })
  })
})

describe('a secret route never runs off loopback (acceptance 2)', () => {
  it('refuses even an allowlisted non-loopback host', () => {
    const verdict = checkRequest({ host: 'app.example.com', pathname: '/api/focus/bridge' }, config)
    expect(verdict).toEqual({ ok: false, status: 403, reason: 'secret-off-loopback' })
  })

  it('admits it on loopback', () => {
    const loopbackConfig = readGuardConfig({ LH_ALLOWED_HOSTS: 'localhost' })
    expect(
      checkRequest({ host: 'localhost:3000', pathname: '/api/focus/bridge' }, loopbackConfig),
    ).toEqual({ ok: true })
    expect(isLoopbackHost('127.0.0.1')).toBe(true)
    expect(isLoopbackHost('::1')).toBe(true)
    expect(isLoopbackHost('app.example.com')).toBe(false)
  })
})

describe('an absent config is deny-by-default (rule 4)', () => {
  it('has empty allowlists and refuses everything', () => {
    const empty = readGuardConfig({})
    expect(empty.allowedHosts).toEqual([])
    expect(checkRequest({ host: 'app.example.com', pathname: '/api/x' }, empty)).toEqual({
      ok: false,
      status: 421,
      reason: 'host-not-configured',
    })
  })
})
