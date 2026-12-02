import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SERVER_HOST,
  DEFAULT_SERVER_PORT,
  isLoopbackHost,
  isValidPort,
  parseHostFlag,
  resolveListenConfig,
} from '../src/platform-server'

describe('server listen config (PLAT-1771)', () => {
  it('defaults to port 3300 on loopback', () => {
    const config = resolveListenConfig([], {})
    expect(config).toMatchObject({
      port: DEFAULT_SERVER_PORT,
      host: DEFAULT_SERVER_HOST,
      portSource: 'default',
      hostSource: 'default',
      warnings: [],
    })
    expect(isLoopbackHost(config.host)).toBe(true)
  })

  it('takes the port from the env and reports its source', () => {
    expect(resolveListenConfig([], { LEARNING_HUB_PORT: '4400' })).toMatchObject({
      port: 4400,
      portSource: 'env',
      warnings: [],
    })
  })

  it('falls back with a warning on a port that is not 1..65535', () => {
    for (const bad of ['0', '65536', 'abc', '-1', '3.5', '']) {
      const config = resolveListenConfig([], { LEARNING_HUB_PORT: bad })
      expect(config.port).toBe(DEFAULT_SERVER_PORT)
      expect(config.portSource).toBe('default')
    }
    const warned = resolveListenConfig([], { LEARNING_HUB_PORT: '0' })
    expect(warned.warnings).toHaveLength(1)
    expect(warned.warnings[0]).toContain('LEARNING_HUB_PORT')
  })

  it('ranks the --host flag above the env var above the default', () => {
    expect(
      resolveListenConfig(['--host', '0.0.0.0'], { LEARNING_HUB_HOST: '192.168.1.9' }),
    ).toMatchObject({ host: '0.0.0.0', hostSource: 'flag' })
    expect(resolveListenConfig(['--host=10.0.0.2'], {})).toMatchObject({
      host: '10.0.0.2',
      hostSource: 'flag',
    })
    expect(resolveListenConfig([], { LEARNING_HUB_HOST: '192.168.1.9' })).toMatchObject({
      host: '192.168.1.9',
      hostSource: 'env',
    })
  })

  it('does not treat a widened bind as loopback', () => {
    expect(isLoopbackHost('0.0.0.0')).toBe(false)
    expect(isLoopbackHost('::')).toBe(false)
    expect(isLoopbackHost('localhost')).toBe(true)
    expect(isLoopbackHost('::1')).toBe(true)
  })

  it('falls back silently when the host value is empty, as the implementation does', () => {
    // apps/server/src/config.ts resolveOr() returns the default for '' before
    // it validates, so an empty value is a fallback with no console warning.
    for (const [argv, env] of [
      [['--host='], {}],
      [[], { LEARNING_HUB_HOST: '' }],
    ] as const) {
      const config = resolveListenConfig(argv, env)
      expect(config.host).toBe(DEFAULT_SERVER_HOST)
      expect(config.hostSource).toBe('default')
      expect(config.warnings).toEqual([])
    }
  })

  it('reads the flag in both spellings and ignores a trailing --host', () => {
    expect(parseHostFlag(['--host', 'a'])).toBe('a')
    expect(parseHostFlag(['--host=b'])).toBe('b')
    expect(parseHostFlag(['--host'])).toBeUndefined()
    expect(parseHostFlag([])).toBeUndefined()
  })

  it('accepts only integer ports in range', () => {
    expect(isValidPort('3300')).toBe(true)
    expect(isValidPort('1')).toBe(true)
    expect(isValidPort('65535')).toBe(true)
    expect(isValidPort('65536')).toBe(false)
    expect(isValidPort('0')).toBe(false)
    expect(isValidPort(' 3300 ')).toBe(true)
    expect(isValidPort(undefined)).toBe(false)
  })
})
