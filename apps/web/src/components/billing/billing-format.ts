'use client'

/**
 * Numbers, money and dates for the billing screens, built from the core's number formatter and the
 * two stored settings it needs (locale and numerals). This file exists so the billing panels do not
 * import the app-wide `@/lib/format` module, which pulls its whole date and calendar surface into the
 * /billing route (check:route-bytes). Money is composed as one left-to-right token, symbol first, so an
 * Arabic line does not read a price backwards.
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
    const symbols = new Map<string, string>()
    const symbol = (currency: string): string => {
      const cached = symbols.get(currency)
      if (cached !== undefined) return cached
      const zero = number(0, {
        style: 'currency',
        currency,
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: 2,
      })
      const found = zero.replace(/[\p{Nd}\p{Cf}.,\s-]/gu, '') || currency
      symbols.set(currency, found)
      return found
    }
    return {
      locale,
      number,
      money: (minor, currency) =>
        `${symbol(currency)} ${number(minor / 100, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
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
