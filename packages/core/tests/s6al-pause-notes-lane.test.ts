import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { en } from '../src/i18n/catalogs/lanes/s6al-pause-notes'
import { ar } from '../src/i18n/catalogs/lanes/s6al-pause-notes.ar'

describe('S6-AL pause notes lane', () => {
  it('has the same keys and the same placeholders in both languages', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    const names = (m: string) =>
      [...new Set([...m.matchAll(/\{(\w+)[,}]/g)].map((x) => x[1]))].sort()
    for (const key of Object.keys(en))
      expect(names(ar[key] as string)).toEqual(names(en[key] as string))
  })

  it('reads the reminder lead in the right plural form in English', () => {
    const t = createTranslator('en', { en })
    expect(t.t('s6al.billing.pauseReminder', { count: 1, date: '2026-03-12' })).toBe(
      'The billing contact is reminded 1 day before the resume, on 2026-03-12.',
    )
    expect(t.t('s6al.billing.pauseReminder', { count: 3, date: '2026-03-12' })).toBe(
      'The billing contact is reminded 3 days before the resume, on 2026-03-12.',
    )
  })

  it('reads the reminder lead in every Arabic plural category', () => {
    const t = createTranslator('ar', { ar })
    // The translator wraps each value in bidi isolates; the words around them are what is asserted.
    const at = (count: number) =>
      t
        .t('s6al.billing.pauseReminder', { count, date: '2026-03-12' })
        .replace(/[\u2066-\u2069]/g, '')
    expect(at(0)).toMatch(/في اليوم نفسه/)
    expect(at(1)).toMatch(/بيوم واحد/)
    expect(at(2)).toMatch(/بيومين/)
    expect(at(3)).toMatch(/بـ 3 أيام/)
    expect(at(11)).toMatch(/بـ 11 يومًا/)
    expect(at(100)).toMatch(/بـ 100 يوم/)
    for (const n of [0, 1, 2, 3, 11, 100]) expect(at(n)).toContain('2026-03-12')
  })
})
