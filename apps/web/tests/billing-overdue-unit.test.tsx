/**
 * The billing screen's overdue line carries its unit in both languages (S40).
 *
 * The chip on `/schedule` used to print "Overdue 3" with the day count missing, so the number read
 * as days only because the English happened to say so. The count is a plural now, which is the one
 * shape that can put "day" next to the number in English and the right Arabic case in Arabic, so
 * this pins the four forms a reader can actually meet.
 */
import { describe, expect, it } from 'vitest'
import { ensureCatalog, CATALOGS } from '@learning-hub/core/i18n/index'
import { createTranslator } from '@learning-hub/core/i18n/index'

describe('the overdue day count', () => {
  it('writes the unit beside the number in English', () => {
    const t = createTranslator('en').t
    expect(t('billing.payment.overdueDays', { days: 1 })).toBe('Overdue by 1 day')
    expect(t('billing.payment.overdueDays', { days: 3 })).toBe('Overdue by 3 days')
  })

  it('uses the Arabic plural forms for one, two and a few', async () => {
    await ensureCatalog('ar')
    const t = createTranslator('ar', undefined).t
    // Arabic has a dual and a "few" (3 to 10) that English does not: a single "days" would read as a
    // foreign plural to an Arabic reader, which is why the key is a plural and not a label + number.
    expect(t('billing.payment.overdueDays', { days: 1 })).toBe('متأخرة بيوم واحد')
    expect(t('billing.payment.overdueDays', { days: 2 })).toBe('متأخرة بيومين')
    expect(t('billing.payment.overdueDays', { days: 5 })).toContain('أيام')
    expect(Object.keys(CATALOGS.ar).length).toBeGreaterThan(1000)
  })
})
