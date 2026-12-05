import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { en } from '../src/i18n/catalogs/lanes/l8-platform-a11y'
import { ar } from '../src/i18n/catalogs/lanes/l8-platform-a11y.ar'

describe('L8 catalog (idle dialog)', () => {
  it('has the same keys in both locales and no key falls back to itself', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    const tr = createTranslator('ar')
    for (const key of Object.keys(en)) expect(tr.t(key)).not.toBe(key)
  })

  it('fills params in Arabic and keeps the English text', () => {
    expect(createTranslator('ar').t('idle.title', { minutes: 12 })).toContain('12')
    expect(createTranslator('en').t('idle.title', { minutes: 12 })).toBe('Away for 12 min')
    expect(createTranslator('ar').dir).toBe('rtl')
  })
})
