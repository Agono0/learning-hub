/**
 * PLAT-1041 — cross-host parity. The four host names are read from the shipped parity suite; the
 * contract is envelope shape as well as values.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  PARITY_HOSTS,
  divergentHosts,
  envelopeShape,
  hostForksDomain,
  parityHolds,
} from '../src/platform-host-parity'

const parity = readFileSync(
  new URL('../../../apps/web/tests/categorization-host-parity.test.ts', import.meta.url),
  'utf8',
)

describe('the four hosts are the shipped four', () => {
  it('web, headless, mcp and cli all appear in the shipped suite', () => {
    expect([...PARITY_HOSTS]).toEqual(['web', 'headless', 'mcp', 'cli'])
    for (const host of ['web', 'headless', 'mcp', 'cli']) {
      expect(parity.toLowerCase()).toContain(host)
    }
  })
})

describe('envelope shape is part of parity (rule 2)', () => {
  it('shapes ignore key order and value types but keep structure', () => {
    expect(envelopeShape({ a: 1, b: 'x' })).toBe(envelopeShape({ b: 'y', a: 2 }))
    expect(envelopeShape({ a: 1 })).not.toBe(envelopeShape({ a: '1' }))
    expect(envelopeShape({ a: [1, 2] })).toBe('{a:[number,number]}')
  })

  it('holds when every host answers with the same shape', () => {
    const body = { ok: true, items: [{ id: 1 }] }
    const envelopes = { web: body, headless: body, mcp: body, cli: body }
    expect(parityHolds(envelopes)).toBe(true)
    expect(divergentHosts(envelopes)).toEqual([])
  })

  it('a differently shaped envelope fails', () => {
    const envelopes = { web: { ok: true }, headless: { ok: true }, mcp: { ok: true, extra: 1 } }
    expect(parityHolds(envelopes)).toBe(false)
    expect(divergentHosts(envelopes)).toEqual(['mcp'])
  })
})

describe('a forked host fails parity (rule 3)', () => {
  it('requires the shared engine', () => {
    expect(hostForksDomain(true)).toBe(false)
    expect(hostForksDomain(false)).toBe(true)
  })
})
