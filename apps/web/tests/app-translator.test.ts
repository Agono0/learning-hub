import { describe, expect, it } from 'vitest'
import { createAppTranslator } from '../src/lib/app-translator'

describe('createAppTranslator', () => {
  it('shares one translator per locale and numerals pair', () => {
    expect(createAppTranslator('ar', 'latn')).toBe(createAppTranslator('ar', 'latn'))
    expect(createAppTranslator('ar', 'latn')).not.toBe(createAppTranslator('ar', 'arab'))
  })

  it('keeps a year free of a separator and Latin by default in Arabic', () => {
    expect(createAppTranslator('ar', 'latn').t('nearby.devices.lastResult', { count: 2026 })).toBe(
      '2026 تغيير في آخر مزامنة',
    )
  })

  it('switches digits only for the arab preference, never the separator style alone', () => {
    const out = createAppTranslator('ar', 'arab').t('nearby.devices.lastResult', { count: 2026 })
    expect(out).toBe('٢٠٢٦ تغيير في آخر مزامنة')
  })

  it('groups only when asked, with the grouping of the same numbering system', () => {
    const t = createAppTranslator('ar', 'arab', { grouping: true }).t
    expect(t('nearby.devices.lastResult', { count: 1290 })).toBe('١٬٢٩٠ تغيير في آخر مزامنة')
  })

  it('takes a surface its own catalogs and still writes the chosen digits', () => {
    const tr = createAppTranslator('ar', 'arab', { catalogs: { ar: { k: 'عدد {n}' } } })
    expect(tr.t('k', { n: 5 })).toBe('عدد ٥')
  })
})
