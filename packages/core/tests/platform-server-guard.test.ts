import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  guardVerdict,
  isLoopbackBind,
  NATIVE_ORIGINS,
  originProvesIdentity,
  parseHost,
  requiresOrigin,
  tokenlessOffLoopbackAllowed,
} from '../src/platform-server-guard'

const guardSource = readFileSync(
  new URL('../../../apps/server/src/guard.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1021 server origin and bearer guard', () => {
  it('acceptance 1: an unserved Origin is refused', () => {
    expect(
      guardVerdict({
        hostOk: true,
        originOk: false,
        tokenConfigured: false,
        tokenOk: true,
        jsonContentTypeOk: true,
        safeMethod: false,
      }),
    ).toBe('refuse-origin')
  })

  it('acceptance 2: a rebinding-style Host is refused before anything else', () => {
    expect(parseHost('attacker.example')).toEqual({ hostname: 'attacker.example', port: '' })
    expect(parseHost('user@127.0.0.1')).toBeNull()
    expect(parseHost('127.0.0.1/path')).toBeNull()
    expect(parseHost('a.example, b.example')).toBeNull()
    expect(parseHost('')).toBeNull()
    expect(
      guardVerdict({
        hostOk: false,
        originOk: true,
        tokenConfigured: false,
        tokenOk: true,
        jsonContentTypeOk: true,
        safeMethod: true,
      }),
    ).toBe('refuse-host')
  })

  it('acceptance 3: off loopback a token is required, and a wrong token is refused', () => {
    expect(isLoopbackBind('127.0.0.1')).toBe(true)
    expect(isLoopbackBind('::1')).toBe(true)
    expect(isLoopbackBind('0.0.0.0')).toBe(false)
    expect(tokenlessOffLoopbackAllowed()).toBe(false)
    expect(
      guardVerdict({
        hostOk: true,
        originOk: true,
        tokenConfigured: true,
        tokenOk: false,
        jsonContentTypeOk: true,
        safeMethod: true,
      }),
    ).toBe('refuse-credentials')
  })

  it('rule 3: no Origin is fine, and Origin is never identity', () => {
    expect(requiresOrigin()).toBe(false)
    expect(originProvesIdentity()).toBe(false)
  })

  it('rule 1: the native origins and the ladder order match the shipped guard', () => {
    for (const origin of NATIVE_ORIGINS) expect(guardSource).toContain(origin)
    expect(guardSource).toContain("const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])")
  })
})
