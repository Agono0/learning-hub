import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SERVER_HOST,
  DEFAULT_SERVER_PORT,
  isLoopbackHost,
  isValidPort,
  parseHostFlag,
  parseWebhookSpec,
  resolveListenConfig,
  WEBHOOK_TIMEOUT_MS,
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

describe('webhook subscriptions (PLAT-1774)', () => {
  const known = ['deck.created', 'card.reviewed'] as const

  it('parses comma-separated eventName=url pairs, trimming around both sides', () => {
    expect(
      parseWebhookSpec('deck.created=http://a.test/hook, card.reviewed = http://b.test/x', known),
    ).toEqual({
      targets: [
        { event: 'deck.created', url: 'http://a.test/hook' },
        { event: 'card.reviewed', url: 'http://b.test/x' },
      ],
      skipped: [],
    })
  })

  it('returns nothing for an absent or blank spec', () => {
    for (const spec of [undefined, '', '   ']) {
      expect(parseWebhookSpec(spec, known)).toEqual({ targets: [], skipped: [] })
    }
  })

  it('skips a malformed entry instead of failing the whole spec', () => {
    const parsed = parseWebhookSpec(
      'deck.created=http://a.test, nonsense, =http://c.test, deck.created=',
      known,
    )
    expect(parsed.targets).toEqual([{ event: 'deck.created', url: 'http://a.test' }])
    expect(parsed.skipped).toEqual([
      { reason: 'malformed' },
      { reason: 'malformed' },
      { reason: 'malformed' },
    ])
  })

  it('treats a trailing equals sign as malformed, even when whitespace follows it', () => {
    // The implementation trims the entry BEFORE looking for `=`, so
    // 'deck.created= ' is 'deck.created=' by the time it is checked, and the
    // equals is last: malformed, not an empty url.
    expect(parseWebhookSpec('deck.created= ', known)).toEqual({
      targets: [],
      skipped: [{ reason: 'malformed' }],
    })
  })

  it('skips an event outside the catalog and names it', () => {
    const parsed = parseWebhookSpec('not.an.event=http://a.test', known)
    expect(parsed.targets).toEqual([])
    expect(parsed.skipped).toEqual([{ reason: 'unknown-event', event: 'not.an.event' }])
  })

  it('keeps the delivery timeout at three seconds', () => {
    expect(WEBHOOK_TIMEOUT_MS).toBe(3000)
  })
})
