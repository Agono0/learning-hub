/**
 * Six English count messages could not reach their own zero sentence.
 *
 * Intl.PluralRules('ar').select(0) is 'zero' and Intl.PluralRules('en').select(0) is 'other', so a
 * sentence parked in a `zero` branch was reachable in Arabic and dead in English: English at zero
 * fell through to `other` and pasted the count into the sentence. Selecting on `=0` reaches the
 * same sentence in every locale, and the Arabic strings are left exactly as they were.
 *
 * The assertion compares the rendering at zero with the rendering at two, digits removed. A zero
 * branch that only pastes the count renders the same sentence as two and fails; a zero sentence of
 * its own renders differently and passes. Nothing here types a catalog sentence, so the copy can
 * change without the test lying about it.
 */
import { describe, expect, it } from 'vitest'
import { formatMessage } from '@learning-hub/core/i18n/index'
import { en as focEn } from '@learning-hub/core/i18n/catalogs/lanes/foc-end'
import { ar as focAr } from '@learning-hub/core/i18n/catalogs/lanes/foc-end.ar'
import { en as inboxEn } from '@learning-hub/core/i18n/catalogs/lanes/l10b-inbox-insights'
import { ar as inboxAr } from '@learning-hub/core/i18n/catalogs/lanes/l10b-inbox-insights.ar'
import { en as designerEn } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar as designerAr } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'
import { en as billingEn } from '@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot'
import { ar as billingAr } from '@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot.ar'

const stripDigits = (text: string) => text.replace(/[0-9\u0660-\u0669]/g, '#')

type Counted = [Record<string, string>, Record<string, string>, string, string]

const MESSAGES: Counted[] = [
  [billingEn, billingAr, 's6l.billing.daysLeft', 'count'],
  [billingEn, billingAr, 's6l.snapshot.daysLeft', 'count'],
  [billingEn, billingAr, 's6l.snapshot.keptDaysLeft', 'count'],
  [focEn, focAr, 'focEnd.offer.line', 'n'],
  [inboxEn, inboxAr, 'notifications.streak.title', 'n'],
  [designerEn, designerAr, 'pagesWs.snapCreated', 'count'],
]

describe('the zero sentence is reachable in English', () => {
  for (const [en, ar, key, param] of MESSAGES) {
    it(`${key} says something of its own at zero`, () => {
      const enZero = formatMessage(en[key], { [param]: 0 }, 'en')
      const enTwo = formatMessage(en[key], { [param]: 2 }, 'en')

      expect(enZero).not.toMatch(/[0-9]/)
      expect(stripDigits(enZero)).not.toBe(stripDigits(enTwo))
      expect(enTwo).toMatch(/2/)
    })

    it(`${key} keeps its Arabic zero sentence`, () => {
      const arZero = formatMessage(ar[key], { [param]: 0 }, 'ar')
      const arTwo = formatMessage(ar[key], { [param]: 2 }, 'ar')

      expect(stripDigits(arZero)).not.toBe(stripDigits(arTwo))
    })
  }
})
