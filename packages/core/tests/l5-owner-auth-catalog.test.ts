import { describe, expect, it } from 'vitest'
import { en } from '../src/i18n/catalogs/lanes/l5-owner-auth'
import { ar } from '../src/i18n/catalogs/lanes/l5-owner-auth.ar'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'

describe('L5 owner-auth catalog', () => {
  it('has the same keys in English and Arabic, none empty', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const v of [...Object.values(en), ...Object.values(ar)])
      expect(v.length).toBeGreaterThan(0)
  })
  it('does not reuse a key from a registered lane', () => {
    const used = new Set(
      Object.entries(LANE_FILES)
        .filter(([name]) => name !== 'l5-owner-auth')
        .flatMap(([, l]) => Object.keys(l.en)),
    )
    for (const k of Object.keys(en)) expect(used.has(k)).toBe(false)
  })
})
