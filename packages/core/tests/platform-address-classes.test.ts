/**
 * PLAT-1031 — private address classes. Every row of the shipped web test table must be classified
 * the same way here, in both directions, and an unparseable literal must fail closed.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHECK_LAYERS, isPrivateIpv4, isRefusedAddressClass } from '../src/platform-address-classes'

const shipped = readFileSync(
  new URL('../../../apps/web/tests/bounded-fetch-address-classes.test.ts', import.meta.url),
  'utf8',
)

function rows(name: 'PRIVATE' | 'PUBLIC'): string[] {
  const block = new RegExp(
    `const ${name}: \\[string, string\\]\\[\\] = \\[([\\s\\S]*?)\\n\\]`,
  ).exec(shipped)?.[1]
  if (!block) throw new Error(`${name} table not found in the shipped test`)
  return [...block.matchAll(/\[\s*'[^']*',\s*'([^']+)'\]/g)].map((m) => m[1] as string)
}

describe('the table is read from the shipped test, not retyped', () => {
  it('parsed both sides', () => {
    expect(rows('PRIVATE').length).toBeGreaterThanOrEqual(25)
    expect(rows('PUBLIC').length).toBeGreaterThanOrEqual(15)
  })
})

describe('refused classes match the shipped table (rule 1)', () => {
  it.each(rows('PRIVATE'))('%s is refused', (address) => {
    expect(isRefusedAddressClass(address)).toBe(true)
  })
})

describe('public neighbours stay allowed (rule 3)', () => {
  it.each(rows('PUBLIC'))('%s is allowed', (address) => {
    expect(isRefusedAddressClass(address)).toBe(false)
  })
})

describe('unparseable literals fail closed (rule 3)', () => {
  it.each(['1:2:3', '::g', '1::2::3', '1:2:3:4:5:6:7:8:9', ':::'])('%s is refused', (address) => {
    expect(isRefusedAddressClass(address)).toBe(true)
  })
})

describe('plain IPv4 boundaries', () => {
  it('refuses the reserved ranges and their neighbours it does not own', () => {
    expect(isPrivateIpv4('192.0.0.255')).toBe(true)
    expect(isPrivateIpv4('192.0.1.1')).toBe(false)
    expect(isPrivateIpv4('198.51.100.7')).toBe(true)
    expect(isPrivateIpv4('198.17.255.255')).toBe(false)
    expect(isPrivateIpv4('203.0.113.9')).toBe(true)
    expect(isPrivateIpv4('8.8.8.8')).toBe(false)
  })

  it('refuses a host that is not an address at all', () => {
    expect(isRefusedAddressClass('')).toBe(true)
  })
})

describe('the check runs at both layers (rule 2)', () => {
  it('names the URL host and every DNS answer', () => {
    expect([...CHECK_LAYERS]).toEqual(['url-host', 'dns-answer'])
  })

  it('the shipped module exports the predicate the pinned fetch applies', () => {
    const source = readFileSync(
      new URL('../../../apps/web/src/server/bounded-fetch.ts', import.meta.url),
      'utf8',
    )
    expect(source).toContain('export function isPrivateAddress')
    expect(source).toContain('setPinnedFetch')
  })
})
