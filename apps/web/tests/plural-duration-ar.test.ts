import { describe, expect, it } from 'vitest'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { createAppTranslator } from '../src/lib/app-translator'

/**
 * The duration counts, rendered. `check:plural` can only see that a message selects on its count;
 * this says what a reader gets for each Arabic category, which is the thing the gate is standing in
 * for. Six counts, one per CLDR category: zero, one, two, few (3-10), many (11-99), other (100+).
 */
const ar = createAppTranslator('ar', 'latn')

const render = (key: string, params: Record<string, number>) =>
  stripIsolates(ar.t(key, params))

describe('a duration count in Arabic', () => {
  const cases: Array<[number, string]> = [
    [0, 'بعد صفر أيام'],
    [1, 'بعد يوم واحد'],
    [2, 'بعد يومين'],
    [3, 'بعد 3 أيام'],
    [11, 'بعد 11 يومًا'],
    [100, 'بعد 100 يوم'],
  ]

  for (const [days, expected] of cases) {
    it(`${days} days reads "${expected}"`, () => {
      expect(render('vaultitems.expiry.d30', { days })).toBe(expected)
    })
  }

  it('minutes use their own six forms', () => {
    expect(render('ambient.screen.session.extended', { minutes: 1 })).toBe('مُدّت الجلسة دقيقة واحدة')
    expect(render('ambient.screen.session.extended', { minutes: 2 })).toBe('مُدّت الجلسة دقيقتين')
    expect(render('ambient.screen.session.extended', { minutes: 5 })).toBe('مُدّت الجلسة 5 دقائق')
    expect(render('ambient.screen.session.extended', { minutes: 40 })).toBe('مُدّت الجلسة 40 دقيقة')
  })

  it('keeps the sentence around the count', () => {
    expect(render('auditTrail.retention.line', { days: 3 })).toBe(
      'تُحفظ الأحداث 3 أيام، ثم تُزال على دفعات كاملة.',
    )
  })
})
