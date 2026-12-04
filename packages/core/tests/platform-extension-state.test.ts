import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_APP_ORIGIN,
  DEFAULT_PORT,
  LOCK_SOURCES,
  normalizePort,
  readLockSource,
  readers,
  upgradesLegacyOnRead,
} from '../src/platform-extension-state'

const stateSource = readFileSync(
  new URL('../../../apps/extension/src/state.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1013 extension state reader', () => {
  it('acceptance 1: an unrecognized or absent source reads as legacy', () => {
    expect(readLockSource(undefined)).toBe('legacy')
    expect(readLockSource('loopback')).toBe('legacy')
    expect(readLockSource('garbage')).toBe('legacy')
    expect(readLockSource(42)).toBe('legacy')
  })

  it('rule 3: the two verified labels read back as themselves', () => {
    expect(readLockSource('loopback-verified')).toBe('loopback-verified')
    expect(readLockSource('fallback-verified')).toBe('fallback-verified')
    expect(LOCK_SOURCES).toEqual(['loopback-verified', 'fallback-verified', 'legacy'])
  })

  it('acceptance 2: a legacy lock never upgrades on read', () => {
    expect(upgradesLegacyOnRead()).toBe(false)
    expect(readLockSource('legacy')).toBe('legacy')
  })

  it('rule 2: the port defaults to 47615 and out-of-range input falls back', () => {
    expect(DEFAULT_PORT).toBe(47615)
    expect(normalizePort(undefined)).toBe(DEFAULT_PORT)
    expect(normalizePort('8080')).toBe(8080)
    expect(normalizePort(0)).toBe(DEFAULT_PORT)
    expect(normalizePort(70000)).toBe(DEFAULT_PORT)
    expect(normalizePort(1.5)).toBe(DEFAULT_PORT)
    expect(DEFAULT_APP_ORIGIN).toBe('http://localhost:3000')
  })

  it('rule 5: one reader, and the labels match the shipped source', () => {
    expect(readers()).toBe(1)
    // The extension state imports the defaults, the labels and the port check from here: one copy.
    expect(stateSource).toContain("from '@learning-hub/core/platform-extension-state/index'")
    expect(stateSource).not.toContain('DEFAULT_PORT = ')
    expect(stateSource).not.toContain("export type LockSource = '")
  })
})
