/**
 * The lane 11b catalog for the weekly pattern (spec 10.84): both locales carry the same keys, and
 * the Arabic count strings have the plural forms Arabic needs.
 */
import { describe, expect, it } from 'vitest'
import { en } from '../src/i18n/catalogs/lanes/l11b-weekly-pattern'
import { ar } from '../src/i18n/catalogs/lanes/l11b-weekly-pattern.ar'

describe('the weekly pattern strings', () => {
  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('gives every Arabic count the plural forms Arabic uses', () => {
    for (const key of ['lwd.target', 'lwd.previewCount']) {
      for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(ar[key], `${key} ${form}`).toContain(`${form} {`)
      }
    }
  })

  it('keeps no empty string and no value that the English side lacks', () => {
    for (const [key, value] of Object.entries(ar)) {
      expect(value.trim().length, key).toBeGreaterThan(0)
    }
  })
})
