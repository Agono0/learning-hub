import { describe, expect, it } from 'vitest'
import { createTranslator, isolate } from '@learning-hub/core/i18n'
import { createAppTranslator } from '../src/lib/app-translator'

// An Arabic message wraps each filled value in a bidi isolate (FSI ... PDI) so a number stays
// intact inside right-to-left text. The expectations below carry those isolates on purpose: the
// numbers and separators are what these tests are about, the isolate is the translator's contract.
describe('createAppTranslator', () => {
  it('shares one translator per locale and numerals pair', () => {
    expect(createAppTranslator('ar', 'latn')).toBe(createAppTranslator('ar', 'latn'))
    expect(createAppTranslator('ar', 'latn')).not.toBe(createAppTranslator('ar', 'arab'))
  })

  it('keeps a year free of a separator and Latin by default in Arabic', () => {
    expect(createAppTranslator('ar', 'latn').t('nearby.devices.lastResult', { count: 2026 })).toBe(
      `${isolate('2026')} تغييرًا في آخر مزامنة`,
    )
  })

  it('switches digits only for the arab preference, never the separator style alone', () => {
    const out = createAppTranslator('ar', 'arab').t('nearby.devices.lastResult', { count: 2026 })
    expect(out).toBe(`${isolate('٢٠٢٦')} تغييرًا في آخر مزامنة`)
  })

  it('groups only when asked, with the grouping of the same numbering system', () => {
    const t = createAppTranslator('ar', 'arab', { grouping: true }).t
    expect(t('nearby.devices.lastResult', { count: 1290 })).toBe(
      `${isolate('١٬٢٩٠')} تغييرًا في آخر مزامنة`,
    )
  })

  it('takes a surface its own catalogs and still writes the chosen digits', () => {
    const tr = createAppTranslator('ar', 'arab', { catalogs: { ar: { k: 'عدد {n}' } } })
    expect(tr.t('k', { n: 5 })).toBe(`عدد ${isolate('٥')}`)
  })

  it('is byte-identical to a translator built without the option when the preference is unset', () => {
    const plain = createTranslator('ar')
    const unset = createAppTranslator('ar', 'auto')
    for (const count of [0, 5, 2026, 1290, 1.23456, -3, 1234567.891]) {
      expect(unset.t('nearby.devices.lastResult', { count })).toBe(
        plain.t('nearby.devices.lastResult', { count }),
      )
    }
    const catalogs = { ar: { k: 'عدد {n}', p: '{n, plural, one {# صف} other {# صفوف}}' } }
    for (const n of [1, 3, 1290, 2.5]) {
      expect(createAppTranslator('ar', 'auto', { catalogs }).t('k', { n })).toBe(
        createTranslator('ar', catalogs).t('k', { n }),
      )
      expect(createAppTranslator('ar', 'auto', { catalogs }).t('p', { n })).toBe(
        createTranslator('ar', catalogs).t('p', { n }),
      )
    }
  })
})
