import { describe, expect, it } from 'vitest'
import { forgetPairing } from '@learning-hub/core/capture/privacy-at-rest'
import {
  DEFAULT_PORT,
  DISCONNECT_KEYS,
  appOriginOf,
  isLockActive,
  normalizeAppOrigin,
  normalizePort,
  parseStoredState,
} from '../src/state'

describe('extension stored state', () => {
  it('accepts only valid TCP ports', () => {
    expect(normalizePort(8080)).toBe(8080)
    expect(normalizePort(' 3000 ')).toBe(3000)
    for (const bad of [0, -1, 70000, 1.5, 'abc', '', null, undefined, {}]) {
      expect(normalizePort(bad)).toBe(DEFAULT_PORT)
    }
  })

  it('parses well-formed state and drops malformed fields', () => {
    expect(
      parseStoredState({
        pairingToken: ' tok ',
        loopbackPort: 1234,
        lastKnownLock: { active: true, endsAt: '2030-01-01T00:00:00Z', domains: ['a.com', 3] },
      }),
    ).toEqual({
      pairingToken: 'tok',
      loopbackPort: 1234,
      lastKnownLock: {
        active: true,
        endsAt: '2030-01-01T00:00:00Z',
        domains: ['a.com'],
        source: 'legacy',
      },
    })
    expect(parseStoredState({ pairingToken: 5, loopbackPort: 'x', lastKnownLock: 'yes' })).toEqual({
      loopbackPort: DEFAULT_PORT,
      lastKnownLock: null,
    })
    expect(parseStoredState({ lastKnownLock: { active: 'true' } }).lastKnownLock).toBeNull()
  })

  it('keeps verified provenance and reads pre-proof `loopback` entries as legacy', () => {
    for (const source of ['loopback-verified', 'fallback-verified']) {
      expect(
        parseStoredState({
          lastKnownLock: { active: true, endsAt: '2030-01-01T00:00:00Z', domains: [], source },
        }).lastKnownLock?.source,
      ).toBe(source)
    }
    // Written by a version before reply signing: never relabeled as verified.
    expect(
      parseStoredState({
        lastKnownLock: {
          active: true,
          endsAt: '2030-01-01T00:00:00Z',
          domains: [],
          source: 'loopback',
        },
      }).lastKnownLock?.source,
    ).toBe('legacy')
  })

  it('treats a lock as active only until it ends', () => {
    const now = Date.parse('2026-01-01T12:00:00Z')
    const lock = { active: true, endsAt: '2026-01-01T13:00:00Z', domains: [] }
    expect(isLockActive(lock, now)).toBe(true)
    expect(isLockActive({ ...lock, endsAt: '2026-01-01T11:00:00Z' }, now)).toBe(false)
    expect(isLockActive({ ...lock, active: false }, now)).toBe(false)
    expect(isLockActive({ ...lock, endsAt: null }, now)).toBe(false)
    expect(isLockActive(null, now)).toBe(false)
  })

  it('accepts https anywhere and plain http only for this machine', () => {
    expect(normalizeAppOrigin('https://app.example.org/some/path?x=1')).toBe(
      'https://app.example.org',
    )
    expect(normalizeAppOrigin('app.example.org')).toBe('https://app.example.org')
    expect(normalizeAppOrigin('http://localhost:3000/')).toBe('http://localhost:3000')
    expect(normalizeAppOrigin('http://127.0.0.1:8080')).toBe('http://127.0.0.1:8080')
    for (const bad of [
      'http://app.example.org',
      'ftp://x.example',
      'https://user:pw@app.example.org',
      'javascript:alert(1)',
      '',
      '   ',
      5,
      null,
    ]) {
      expect(normalizeAppOrigin(bad)).toBeNull()
    }
  })

  it('keeps a saved origin, drops an invalid one, and defaults when absent', () => {
    const saved = parseStoredState({ appOrigin: 'https://app.example.org/x' })
    expect(saved.appOrigin).toBe('https://app.example.org')
    expect(appOriginOf(saved)).toBe('https://app.example.org')
    const bad = parseStoredState({ appOrigin: 'http://app.example.org' })
    expect('appOrigin' in bad).toBe(false)
    expect(appOriginOf(bad)).toBe('http://localhost:3000')
  })
})

describe('disconnect', () => {
  it('removes the token and the lock it vouched for, and keeps port and address', () => {
    expect([...DISCONNECT_KEYS]).toEqual(['pairingToken', 'lastKnownLock'])
    // the token key is the one CAP-006's forgetPairing names, not a second spelling of it
    expect(DISCONNECT_KEYS).toContain(forgetPairing().removed[0])
    const stored: Record<string, unknown> = {
      pairingToken: 't',
      loopbackPort: 5000,
      appOrigin: 'https://a.example',
      lastKnownLock: { active: true },
    }
    for (const key of DISCONNECT_KEYS) delete stored[key]
    const state = parseStoredState(stored)
    expect(state.pairingToken).toBeUndefined()
    expect(state.loopbackPort).toBe(5000)
    expect(state.appOrigin).toBe('https://a.example')
  })
})
