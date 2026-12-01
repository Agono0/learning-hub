import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HOST,
  DEFAULT_PORT,
  defaultBind,
  ownsDbPathLogic,
  resolveHost,
  resolvePort,
} from '../src/platform-server-config'

const configSource = readFileSync(
  new URL('../../../apps/server/src/config.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1022 server runtime configuration', () => {
  it('acceptance 1: defaults bind to 127.0.0.1:3300', () => {
    expect(defaultBind()).toBe('127.0.0.1:3300')
    expect(resolvePort(undefined)).toBe(DEFAULT_PORT)
    expect(resolveHost(undefined, undefined)).toBe(DEFAULT_HOST)
  })

  it('acceptance 2: the flag beats the env var, which beats the default', () => {
    expect(resolveHost('0.0.0.0', '192.168.1.5')).toBe('0.0.0.0')
    expect(resolveHost(undefined, '192.168.1.5')).toBe('192.168.1.5')
    expect(resolveHost('  ', ' ')).toBe(DEFAULT_HOST)
  })

  it('acceptance 3: an invalid port fails at startup', () => {
    expect(resolvePort('4000')).toBe(4000)
    expect(() => resolvePort('abc')).toThrow('LEARNING_HUB_PORT must be an integer 1-65535')
    expect(() => resolvePort('70000')).toThrow(/integer 1-65535/)
    expect(() => resolvePort('1.5')).toThrow(/integer 1-65535/)
  })

  it('rule 3: the db path is not the server’s own logic', () => {
    expect(ownsDbPathLogic()).toBe(false)
    expect(configSource).toContain('resolveDbPath')
  })

  it('rule 1/2: the defaults match the shipped config', () => {
    expect(configSource).toContain(`portSchema, ${DEFAULT_PORT}`)
    expect(configSource).toContain(`hostSchema, '${DEFAULT_HOST}'`)
  })
})
