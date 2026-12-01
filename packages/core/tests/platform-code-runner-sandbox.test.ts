/**
 * PLAT-1038 — the worker sandbox policy. The blocked list is read from the shipped worker module,
 * and the prototype-chain case is built explicitly, because that is the case naive sandboxes miss.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  WORKER_BLOCKED_GLOBALS,
  isNeutralized,
  isSecurityBoundary,
  policyCovers,
  reachableGlobals,
} from '../src/platform-code-runner-sandbox'

const worker = readFileSync(
  new URL('../../../apps/web/src/ui/exercises/code-runner.ts', import.meta.url),
  'utf8',
)

const shippedList = (): string[] => {
  const block =
    /export const WORKER_BLOCKED_GLOBALS = \[([\s\S]*?)\] as const/.exec(worker)?.[1] ?? ''
  return [...block.matchAll(/'([^']+)'/g)].map((m) => m[1] as string)
}

describe('the policy list is the shipped one', () => {
  it('every shipped name is in this module and nothing extra', () => {
    expect(shippedList().length).toBeGreaterThan(10)
    expect([...WORKER_BLOCKED_GLOBALS]).toEqual(shippedList())
  })
})

describe('neutralization covers the instance and its prototypes (rules 2-3)', () => {
  it('an instance property set to undefined is neutralized', () => {
    const scope = Object.defineProperty({}, 'fetch', { value: undefined })
    expect(isNeutralized(scope, 'fetch')).toBe(true)
  })

  it('a global inherited through the prototype chain is not neutralized until it is shadowed', () => {
    const proto = { fetch: () => 'live' }
    const scope = Object.create(proto) as Record<string, unknown>
    expect(isNeutralized(scope, 'fetch')).toBe(false)
    Object.defineProperty(scope, 'fetch', { value: undefined })
    expect(isNeutralized(scope, 'fetch')).toBe(true)
  })

  it('a two-level chain with a live name on the grandparent is reported', () => {
    const grandparent = { WebSocket: class {} }
    const parent = Object.create(grandparent) as object
    const scope = Object.create(parent) as object
    expect(reachableGlobals(scope, ['WebSocket'])).toEqual(['WebSocket'])
    expect(policyCovers(scope, ['WebSocket'])).toBe(false)
  })

  it('a fully neutralized chain passes', () => {
    const proto = {}
    const scope = Object.create(proto) as Record<string, unknown>
    for (const name of WORKER_BLOCKED_GLOBALS) {
      Object.defineProperty(scope, name, { value: undefined, writable: false, configurable: false })
    }
    expect(reachableGlobals(scope)).toEqual([])
    expect(policyCovers(scope)).toBe(true)
  })
})

describe('the policy and the mechanism move together (rule 4)', () => {
  it('a name added to the list without neutralization fails', () => {
    const scope = { fetch: undefined, someNewGlobal: () => 'live' }
    expect(policyCovers(scope, ['fetch', 'someNewGlobal'])).toBe(false)
    expect(reachableGlobals(scope, ['fetch', 'someNewGlobal'])).toEqual(['someNewGlobal'])
  })

  it('the shipped preamble walks the prototype chain, not just the instance', () => {
    expect(worker).toContain('Object.getPrototypeOf(o)')
    expect(worker).toContain('Object.defineProperty(o, blocked[i]')
  })
})

describe('defence in depth, not a boundary (rule 5)', () => {
  it('says so', () => {
    expect(isSecurityBoundary()).toBe(false)
  })
})
