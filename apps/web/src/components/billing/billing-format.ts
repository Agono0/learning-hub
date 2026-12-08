'use client'

/**
 * Numbers, money and dates for the billing screens, built from the core's number formatter and the
 * two stored settings it needs (locale and numerals). This file exists so the billing panels do not
 * import the app-wide `@/lib/format` module, which pulls its whole date and calendar surface into the
 * /billing route (check:route-bytes).
 */
import { useMemo } from 'react'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { isolate } from '@learning-hub/core/i18n/isolate'
import { useStoredSetting } from '@/lib/settings-store'

export interface BillingFormat {
  locale: string
  number: (value: number, options?: Intl.NumberFormatOptions) => string
  money: (minor: number, currency: string) => string
  /** A calendar day from an ISO instant, in UTC, written out in the reader's language. */
  day: (iso: string) => string
}

export function useBillingFormat(): BillingFormat {
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  return useMemo(() => {
    const number = (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(value, locale, options, numerals)
    return {
      locale,
      number,
      // The one formatter every amount on the billing page goes through: the invoice rows, the
      // year's totals, the settle list and the records list. The amount comes back isolated as one
      // unit (LAN-003) because a Latin currency code or symbol beside digits in another script
      // takes its side from the paragraph around it otherwise: the same amount read "US$ 223.00"
      // in the totals block and "$US 223.00" in the row below it. FSI/PDI pin the order inside the
      // run and keep it whole in the sentence; the fallback is isolated with it so a failed format
      // still reads as one piece.
      money: (minor, currency) => {
        try {
          return isolate(number(minor / 100, { style: 'currency', currency }))
        } catch {
          return isolate(`${(minor / 100).toFixed(2)} ${currency}`)
        }
      },
      day: (iso) => {
        const at = new Date(iso)
        if (Number.isNaN(at.getTime())) return iso
        try {
          return new Intl.DateTimeFormat(`${locale}-u-nu-latn`, {
            dateStyle: 'long',
            timeZone: 'UTC',
          }).format(at)
        } catch {
          return iso.slice(0, 10)
        }
      },
    }
  }, [locale, numerals])
}
