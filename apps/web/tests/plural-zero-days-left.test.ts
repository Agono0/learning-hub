/**
 * "Deleted today" and "The next charge is today" are selected at a count of zero in English.
 *
 * Both strings used the ICU category `zero`, which English does not have: an English plural
 * selects on `one` and `other` only, so a count of 0 fell through to `other` and the panel said
 * "Deleted in 0 days" and "The next charge is in 0 days". `=0` is the exact-value selector that
 * works in every language, and it is what the sentence meant.
 *
 * Arabic was never broken here, because Arabic has a real `zero` category. That is asserted too,
 * so a later change to `=0` in Arabic is a choice rather than a fix, and the two languages cannot
 * drift apart silently.
 */
import { describe, expect, it } from 'vitest'
import { formatMessage } from '@learning-hub/core/i18n/plural'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot.ar'

const say = (catalog: Record<string, string>, key: string, count: number, locale: string) =>
  formatMessage(catalog[key] as string, { count }, locale)

describe('a count of zero reads as today, not as "in 0 days"', () => {
  it('the snapshot retention line', () => {
    expect(say(en, 's6l.snapshot.daysLeft', 0, 'en')).toBe('Deleted today')
    expect(say(en, 's6l.snapshot.daysLeft', 1, 'en')).toBe('Deleted tomorrow')
    expect(say(en, 's6l.snapshot.daysLeft', 5, 'en')).toBe('Deleted in 5 days')
  })

  it('the next-charge line', () => {
    expect(say(en, 's6l.billing.daysLeft', 0, 'en')).toBe('The next charge is today')
    expect(say(en, 's6l.billing.daysLeft', 1, 'en')).toBe('The next charge is tomorrow')
    expect(say(en, 's6l.billing.daysLeft', 5, 'en')).toBe('The next charge is in 5 days')
  })

  it('Arabic selects its own zero category, which was never the broken side', () => {
    expect(say(ar, 's6l.snapshot.daysLeft', 0, 'ar')).toBe('تُحذف اليوم')
    expect(say(ar, 's6l.billing.daysLeft', 0, 'ar')).toBe('التحصيل القادم اليوم')
  })
})
