/**
 * Changing the billing currency (CUC-001 to CUC-003, spec 15.46).
 *
 * The workspace paying in the wrong currency: the change, what the provider allows, and the
 * record that keeps every invoice in the currency it was issued in.
 *
 * The rules this module holds:
 *
 * - A change touches future invoices only and takes effect at the next renewal, one change
 *   per stated window, with the plan's live price in the new currency on the confirm
 *   (CUC-001 rules 1 to 4), and the billing timezone stays independent (rule 5).
 * - The offered currencies are what the provider confirms at display time, a provider
 *   rejection leaves the subscription as it was, dunning blocks a change, and two pending
 *   billing changes never stack (CUC-002).
 * - Every attempt is recorded with the figures it showed, invoices display in their issued
 *   currency, and no analytics or digest carries it (CUC-003).
 */

export const CURRENCY_CHANGE_WINDOW_DAYS = 90

export interface CurrencyState {
  current: string
  pending: { currency: string; effectiveOn: string } | null
  lastChangedAt: string | null
}

export type ChangeResult =
  | {
      ok: true
      pending: { currency: string; effectiveOn: string }
      confirm: { priceLine: string; effectiveOn: string; windowLine: string; timezoneLine: string }
      audit: { actor: string; from: string; to: string; priceShown: string; effectiveOn: string }
    }
  | { ok: false; reason: string; kind: 'window' | 'stacked' | 'dunning' | 'unsupported' | 'price' }

/** CUC-001 and CUC-002 rules 1 to 4: one change per window, next renewal, live price, no stacking. */
export function requestChange(input: {
  actorId: string
  state: CurrencyState
  target: string
  supported: readonly string[]
  livePrice: { amount: string; currency: string } | null
  nextRenewal: string
  paymentFailing: boolean
  now: string
}): ChangeResult {
  if (!input.supported.includes(input.target)) {
    return {
      ok: false,
      kind: 'unsupported',
      reason: `${input.target} is not a currency the provider bills this plan in. The list comes from the provider each time this screen opens.`,
    }
  }
  if (input.paymentFailing) {
    return {
      ok: false,
      kind: 'dunning',
      reason: 'This workspace has an open payment failure. Clear it before changing currency.',
    }
  }
  if (input.state.pending !== null) {
    return {
      ok: false,
      kind: 'stacked',
      reason: `A change to ${input.state.pending.currency} is already pending for ${input.state.pending.effectiveOn}. One pending billing change at a time.`,
    }
  }
  if (input.state.lastChangedAt !== null) {
    const daysSince = Math.floor(
      (Date.parse(input.now) - Date.parse(input.state.lastChangedAt)) / 86_400_000,
    )
    if (daysSince < CURRENCY_CHANGE_WINDOW_DAYS) {
      return {
        ok: false,
        kind: 'window',
        reason: `The currency last changed ${daysSince} days ago. It can change once every ${CURRENCY_CHANGE_WINDOW_DAYS} days.`,
      }
    }
  }
  if (input.livePrice === null || input.livePrice.currency !== input.target) {
    return {
      ok: false,
      kind: 'price',
      reason: 'The price book gave no price in that currency for this plan. Nothing was changed.',
    }
  }
  return {
    ok: true,
    pending: { currency: input.target, effectiveOn: input.nextRenewal },
    confirm: {
      priceLine: `This plan costs ${input.livePrice.amount} ${input.target} from the current price book. Prices are set per currency, not converted, so the figure may differ from a conversion.`,
      effectiveOn: input.nextRenewal,
      windowLine: `Future invoices only. The currency can change once every ${CURRENCY_CHANGE_WINDOW_DAYS} days.`,
      timezoneLine:
        'The billing timezone is a separate setting and does not change with the currency.',
    },
    audit: {
      actor: input.actorId,
      from: input.state.current,
      to: input.target,
      priceShown: `${input.livePrice.amount} ${input.target}`,
      effectiveOn: input.nextRenewal,
    },
  }
}

/** CUC-002 rule 2: a provider rejection is plain and leaves the subscription alone. */
export function providerRejection(input: { reasonClass: string; current: string }): {
  subscriptionUnchanged: string
  line: string
  audit: string
} {
  return {
    subscriptionUnchanged: input.current,
    line: `The provider refused the change: ${input.reasonClass}. Your subscription still bills in ${input.current}.`,
    audit: 'billing.currency.attempt_failed',
  }
}

/** CUC-003 rule 1: the record freezes the figures the owner decided on. */
export function changeRecord(input: {
  audit: { actor: string; from: string; to: string; priceShown: string; effectiveOn: string }
}): { line: string } {
  return {
    line: `${input.audit.actor} changed billing from ${input.audit.from} to ${input.audit.to} at ${input.audit.priceShown}, effective ${input.audit.effectiveOn}.`,
  }
}

/** CUC-003 rule 2: each invoice reads in its own currency, and any cross-currency total states its basis. */
export function invoiceList(input: {
  invoices: readonly { id: string; amount: string; currency: string }[]
}): { lines: readonly string[]; crossCurrencyTotal: null | { basis: string } } {
  const currencies = new Set(input.invoices.map((invoice) => invoice.currency))
  return {
    lines: input.invoices.map((invoice) => `${invoice.id}: ${invoice.amount} ${invoice.currency}`),
    crossCurrencyTotal:
      currencies.size > 1
        ? {
            basis:
              'display only, each invoice in its own currency; no conversion is applied to the documents',
          }
        : null,
  }
}

/** CUC-003 rules 3 and 4: the pending state is named on screen, and nothing analytical carries it. */
export function billingScreenLine(input: { state: CurrencyState }): {
  line: string
  inAnalytics: false
} {
  const line =
    input.state.pending === null
      ? `This workspace bills in ${input.state.current}.`
      : `This workspace bills in ${input.state.current} until ${input.state.pending.effectiveOn}, then in ${input.state.pending.currency}.`
  return { line, inAnalytics: false }
}
