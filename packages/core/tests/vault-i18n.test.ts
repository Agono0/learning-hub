import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n/index'

/** The vault UI strings must exist in both languages with the same {placeholders}. */
// A plural or select block names its argument too: `{count, plural, ...}` carries `count`.
const names = (v: string) =>
  [...new Set([...v.matchAll(/\{(\w+)(?=[,}])/g)].map((m) => m[1]))].sort()

describe('vault i18n', () => {
  const en = CATALOGS.en as Record<string, string>
  const ar = CATALOGS.ar as Record<string, string>
  const keys = Object.keys(en).filter((k) => k.startsWith('vault.'))
  it('has vault keys', () => expect(keys.length).toBeGreaterThan(60))
  it('has an Arabic text for every English key', () => {
    for (const k of keys) expect(ar[k], k).toBeTruthy()
  })
  it('keeps the same placeholders in both languages', () => {
    for (const k of keys) expect(names(ar[k]), k).toEqual(names(en[k]))
  })
  it('does not leave English text as the Arabic one', () => {
    for (const k of keys) expect(ar[k], k).not.toBe(en[k])
  })
})
