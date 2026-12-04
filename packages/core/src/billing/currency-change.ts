/**
 * Changing the billing currency (CUC-001 to CUC-003, spec 15.46).
 *
 * The rare but real case: the workspace pays in the wrong currency and needs the
 * right one. Currency and billing timezone are separate settings; invoices are
 * immutable documents, so a currency change touches the future only.
 *
 * The rules this module holds:
 *
 * - The change applies to future invoices only (rule 1): re-denominating issued
 *   documents is not a currency change.
 * - A stated window limits changes - one per window - shown on the screen
 *   (rule 2).
 * - The confirm shows the plan's price in the new currency from the current price
 *   book, never a converted figure (rule 3), because prices are set per currency.
 * - The change takes effect at the next renewal, never mid-period (rule 4).
 * - The billing timezone does not change with the currency (rule 5).
 */
import { message, type Message } from '../i18n/message'

/** One change per this many months, per workspace (rule 2). */
export const CURRENCY_CHANGE_WINDOW_MONTHS = 12

const DAY_MS = 24 * 60 * 60 * 1000

function addMonths(day: string, months: number): string {
  const base = new Date(`${day}T00:00:00.000Z`)
  const next = new Date(base.getTime())
  next.setUTCMonth(next.getUTCMonth() + months)
  return next.toISOString().slice(0, 10)
}

export type CurrencyChangeDecision =
  | {
      ok: true
      from: string
      to: string
      /** Rule 4. */
      effectiveOn: string
      appliesToIssuedInvoices: false
      /** Rule 3: the price comes from the book in the new currency. */
      priceSource: 'current-price-book'
      convertedFromOldCurrency: false
      /** Rule 5. */
      billingTimezoneUnchanged: true
      nextChangeAllowedOn: string
    }
  | { ok: false; reason: Message }

/**
 * Decide a currency change. `supportedCurrencies` and `priceInNewCurrencyMinor`
 * are the provider's and the price book's answers, asked and not assumed.
 */
export function decideCurrencyChange(input: {
  actorIsOwner: boolean
  currentCurrency: string
  nextCurrency: string
  supportedCurrencies: readonly string[]
  priceInNewCurrencyMinor: number | null
  today: string
  lastChangeOn: string | null
  nextRenewalOn: string
}): CurrencyChangeDecision {
  if (!input.actorIsOwner)
    return { ok: false, reason: message('billing.records.refusal.currency-owner') }
  if (input.nextCurrency === input.currentCurrency) {
    return { ok: false, reason: message('billing.records.refusal.currency-same') }
  }
  if (!input.supportedCurrencies.includes(input.nextCurrency)) {
    return {
      ok: false,
      reason: message('billing.records.refusal.currency-unsupported', {
        currency: input.nextCurrency,
      }),
    }
  }
  if (input.priceInNewCurrencyMinor === null || input.priceInNewCurrencyMinor <= 0) {
    return { ok: false, reason: message('billing.records.refusal.currency-no-price') }
  }
  if (input.lastChangeOn !== null) {
    const allowedFrom = addMonths(input.lastChangeOn, CURRENCY_CHANGE_WINDOW_MONTHS)
    if (input.today < allowedFrom) {
      return {
        ok: false,
        reason: message('billing.records.refusal.currency-window', {
          months: CURRENCY_CHANGE_WINDOW_MONTHS,
          from: allowedFrom,
        }),
      }
    }
  }
  return {
    ok: true,
    from: input.currentCurrency,
    to: input.nextCurrency,
    effectiveOn: input.nextRenewalOn,
    appliesToIssuedInvoices: false,
    priceSource: 'current-price-book',
    convertedFromOldCurrency: false,
    billingTimezoneUnchanged: true,
    nextChangeAllowedOn: addMonths(input.today, CURRENCY_CHANGE_WINDOW_MONTHS),
  }
}

/** Rule 2: the screen's own line about the window. */
export function currencyWindowNote(input: { lastChangeOn: string | null }): string {
  if (input.lastChangeOn === null) {
    return `The billing currency can be changed once every ${CURRENCY_CHANGE_WINDOW_MONTHS} months.`
  }
  return `The billing currency was last changed on ${input.lastChangeOn}; the next change is available on ${addMonths(
    input.lastChangeOn,
    CURRENCY_CHANGE_WINDOW_MONTHS,
  )}.`
}

/** Rules 4 and 5: what a currency change does not touch. */
export function currencyChangeBoundaries(): {
  changesIssuedInvoices: false
  changesBillingTimezone: false
  changesMidPeriod: false
} {
  return { changesIssuedInvoices: false, changesBillingTimezone: false, changesMidPeriod: false }
}

export { DAY_MS as CURRENCY_DAY_MS }
