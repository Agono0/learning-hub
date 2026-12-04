'use client'

/**
 * Numbers, money and dates for the billing screens, built from the core's number formatter and the
 * two stored settings it needs (locale and numerals). This file exists so the billing panels do not
 * import the app-wide `@/lib/format` module, which pulls its whole date and calendar surface into the
 * /billing route (check:route-bytes).
 */
import { useMemo } from 'react'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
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
      // The same call the invoice table makes (its own formatter is this one with the same locale and
      // numerals), so one amount reads the same everywhere on the billing page.
      money: (minor, currency) => {
        try {
          return number(minor / 100, { style: 'currency', currency })
        } catch {
          return `${(minor / 100).toFixed(2)} ${currency}`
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
