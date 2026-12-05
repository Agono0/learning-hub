import { describe, expect, it } from 'vitest'
import {
  BRIDGE_ROUTES,
  IDLE_STOP_MS,
  OFF,
  answer,
  disable,
  enable,
  isLoopbackPeer,
  record,
  rotateToken,
  shouldStop,
} from '../src/bridge/routes'

const state = enable({ nowMs: 0, token: 'tok', port: 43219 })

describe('loopback bridge (DSK-011)', () => {
  it('is off by default and off after a disable', () => {
    expect(OFF.enabled).toBe(false)
    expect(disable()).toEqual(OFF)
    expect(
      answer({ state: OFF, method: 'GET', path: '/health', peer: '127.0.0.1', token: 'x' }).status,
    ).toBe(404)
  })

  it('refuses a peer that is not loopback', () => {
    expect(isLoopbackPeer('127.0.0.1')).toBe(true)
    expect(isLoopbackPeer('::1')).toBe(true)
    expect(isLoopbackPeer('::ffff:127.0.0.1')).toBe(true)
    expect(isLoopbackPeer('10.0.0.5')).toBe(false)
    expect(
      answer({ state, method: 'GET', path: '/health', peer: '10.0.0.5', token: 'tok' }),
    ).toEqual({
      status: 401,
      reason: 'not-loopback',
    })
  })

  it('needs this session token', () => {
    expect(
      answer({ state, method: 'GET', path: '/health', peer: '127.0.0.1', token: 'nope' }),
    ).toEqual({ status: 401, reason: 'bad-token' })
    expect(
      answer({ state, method: 'GET', path: '/health', peer: '127.0.0.1', token: 'tok' }).status,
    ).toBe(200)
  })

  it('answers 404 for a route outside the fixed list, with no detail', () => {
    const r = answer({ state, method: 'GET', path: '/secrets', peer: '127.0.0.1', token: 'tok' })
    expect(r).toEqual({ status: 404, reason: 'unknown-route' })
    expect(Object.keys(r).sort()).toEqual(['reason', 'status'])
    expect(BRIDGE_ROUTES.every((r2) => r2.path.startsWith('/'))).toBe(true)
  })

  it('accepts a callback once and refuses the second use', () => {
    const first = answer({
      state,
      method: 'POST',
      path: '/auth/callback',
      peer: '127.0.0.1',
      token: 'tok',
      callbackId: 'c1',
    })
    expect(first.status).toBe(200)
    const after = record(state, { nowMs: 10, callbackId: 'c1' })
    expect(after.usedCallbacks).toEqual(['c1'])
    expect(
      answer({
        state: after,
        method: 'POST',
        path: '/auth/callback',
        peer: '127.0.0.1',
        token: 'tok',
        callbackId: 'c1',
      }),
    ).toEqual({
      status: 409,
      reason: 'callback-used',
    })
    expect(
      answer({ state, method: 'POST', path: '/auth/callback', peer: '127.0.0.1', token: 'tok' }),
    ).toEqual({
      status: 409,
      reason: 'callback-used',
    })
  })

  it('stops on quit and after thirty idle minutes', () => {
    expect(shouldStop(state, IDLE_STOP_MS - 1, false)).toBe(false)
    expect(shouldStop(state, IDLE_STOP_MS, false)).toBe(true)
    expect(shouldStop(state, 1, true)).toBe(true)
    const active = record(state, { nowMs: IDLE_STOP_MS })
    expect(shouldStop(active, IDLE_STOP_MS + 1, false)).toBe(false)
    expect(shouldStop(OFF, IDLE_STOP_MS, true)).toBe(false)
  })

  it('rotates the token on app start and forgets used callbacks', () => {
    const used = record(state, { nowMs: 5, callbackId: 'c1' })
    const next = rotateToken(used, 'tok2', 100)
    expect(next.token).toBe('tok2')
    expect(next.usedCallbacks).toEqual([])
    expect(
      answer({ state: next, method: 'GET', path: '/health', peer: '127.0.0.1', token: 'tok' })
        .status,
    ).toBe(401)
    expect(
      answer({ state: next, method: 'GET', path: '/health', peer: '127.0.0.1', token: 'tok2' })
        .status,
    ).toBe(200)
  })
})
