import { describe, expect, it } from 'vitest'
import {
  bootDbLine,
  exposedBindWarning,
  HEALTH_PATH,
  healthPayload,
  isLivenessPayload,
  livenessPayload,
  SERVER_NAME,
  SERVER_VERSION,
} from '../src/platform-server/entry'

describe('health payload (PLAT-1770)', () => {
  it('reports liveness, identity, rounded uptime and the resolved database path', () => {
    expect(healthPayload({ uptimeSeconds: 12.6, dbPath: '/data/hub.sqlite' })).toEqual({
      ok: true,
      name: SERVER_NAME,
      version: SERVER_VERSION,
      uptimeSeconds: 13,
      db: '/data/hub.sqlite',
    })
  })

  it('rounds uptime rather than reporting a fraction', () => {
    expect(healthPayload({ uptimeSeconds: 0.4, dbPath: '/x' }).uptimeSeconds).toBe(0)
    expect(healthPayload({ uptimeSeconds: 59.5, dbPath: '/x' }).uptimeSeconds).toBe(60)
  })

  it('names the health route as recorded', () => {
    expect(HEALTH_PATH).toBe('/health')
  })
})

describe('liveness payload (PLAT-1770)', () => {
  it('answers exactly one key, because the route is served without a token', () => {
    expect(livenessPayload()).toEqual({ ok: true })
    expect(Object.keys(livenessPayload())).toEqual(['ok'])
  })

  it('recognises the exact liveness shape and nothing wider', () => {
    expect(isLivenessPayload({ ok: true })).toBe(true)
    expect(isLivenessPayload({ ok: true, db: '/x' })).toBe(false)
    expect(isLivenessPayload({ ok: false })).toBe(false)
    expect(isLivenessPayload({ ok: 'true' })).toBe(false)
    expect(isLivenessPayload(null)).toBe(false)
    expect(isLivenessPayload('ok')).toBe(false)
  })
})

describe('boot lines (PLAT-1770)', () => {
  it('names the database file at boot', () => {
    expect(bootDbLine('/data/hub.sqlite')).toBe('[server] db: /data/hub.sqlite')
  })

  it('refuses a server with no token at boot, whatever the bind', () => {
    expect(exposedBindWarning({ allowUnauthenticated: false, hasToken: true })).toBeNull()
    expect(exposedBindWarning({ allowUnauthenticated: true, hasToken: true })).toBeNull()
    expect(exposedBindWarning({ allowUnauthenticated: false, hasToken: false })).toContain(
      'refusing to start',
    )
    // The escape hatch no longer changes the outcome, and the message says so instead of promising a
    // server that will not listen.
    expect(exposedBindWarning({ allowUnauthenticated: true, hasToken: false })).toContain(
      'no longer changes that',
    )
  })
})
