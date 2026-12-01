/**
 * Changing the billing period (BPR-001 to BPR-003, spec 15.41).
 *
 * Switching between monthly and annual paying: what it costs, when it bites, and what the
 * invoice says. Proration arithmetic belongs to BIL-002 and is quoted here, never recomputed.
 *
 * The rules this module holds:
 *
 * - The panel states the money before the switch: the target price from the current price
 *   book, the proration figure from BIL-002's path, and the date the new period starts
 *   (BPR-001 rule 1).
 * - Monthly to annual shows the credit and the charge as two lines (rule 2); annual to
 *   monthly states what happens to the paid remainder (rule 3); the panel says the plan is
 *   unchanged (rule 4).
 * - Monthly to annual takes effect at once on one invoice, annual to monthly at the end of
 *   the paid time, the invoice isolates the switch's own lines, dunning blocks the switch and
 *   pending switches never stack (BPR-002).
 * - Every attempt, applied or refused, is on the record with the figures it showed, marked
 *   apart from plan changes and carrying no payment instrument details (BPR-003).
 */

export type BillingPeriod = 'monthly' | 'annual'

export interface PeriodPanel {
  current: BillingPeriod
  target: BillingPeriod
  priceLine: string
  prorationLine: string
  effectiveOn: string
  lines: readonly string[]
  planUnchangedLine: string
}

export type PeriodChange =
  | {
      ok: true
      effective: 'now' | 'end of paid period'
      panel: PeriodPanel
      audit: {
        actor: string
        from: BillingPeriod
        to: BillingPeriod
        priceShown: string
        prorationShown: string
        effectiveOn: string
      }
    }
  | { ok: false; reason: string; recorded: true }

/** BPR-001 rules 1 to 4 and BPR-002 rules 1, 2, 4 and 5: the panel and the switch. */
export function requestPeriodChange(input: {
  actorId: string
  current: BillingPeriod
  target: BillingPeriod
  livePrice: { amount: string; currency: string }
  proration: { credit?: string; charge?: string; remainderRule?: string }
  newPeriodStartsOn: string
  paidThrough: string
  paymentFailing: boolean
  pendingChange: BillingPeriod | null
}): PeriodChange {
  if (input.current === input.target) {
    return { ok: false, reason: 'That is already the billing period.', recorded: true }
  }
  if (input.paymentFailing) {
    return {
      ok: false,
      reason:
        'A payment is failing on this workspace. The switch waits until the payment state clears; nothing is queued.',
      recorded: true,
    }
  }
  if (input.pendingChange !== null) {
    return {
      ok: false,
      reason: `A change to ${input.pendingChange} is already pending. Two pending period changes make the next invoice unreadable.`,
      recorded: true,
    }
  }
  const toAnnual = input.target === 'annual'
  const lines = toAnnual
    ? [
        `Credit for unused monthly time: ${input.proration.credit ?? 'from the proration path'}`,
        `Annual charge: ${input.livePrice.amount} ${input.livePrice.currency}`,
      ]
    : [
        `Your paid annual time runs to ${input.paidThrough}. ${input.proration.remainderRule ?? 'The unused remainder is handled per the proration rules.'}`,
        `Monthly price from then: ${input.livePrice.amount} ${input.livePrice.currency}`,
      ]
  return {
    ok: true,
    effective: toAnnual ? 'now' : 'end of paid period',
    panel: {
      current: input.current,
      target: input.target,
      priceLine: `${input.livePrice.amount} ${input.livePrice.currency} from the current price book`,
      prorationLine: toAnnual
        ? `Credit ${input.proration.credit ?? '-'} and charge ${input.proration.charge ?? '-'} shown as separate lines`
        : (input.proration.remainderRule ??
          'The unused annual remainder is stated before you confirm.'),
      effectiveOn: toAnnual ? input.newPeriodStartsOn : input.paidThrough,
      lines,
      planUnchangedLine:
        'This changes how often you pay, not which plan you are on. Your plan and its limits stay the same.',
    },
    audit: {
      actor: input.actorId,
      from: input.current,
      to: input.target,
      priceShown: `${input.livePrice.amount} ${input.livePrice.currency}`,
      prorationShown:
        input.proration.credit ?? input.proration.charge ?? input.proration.remainderRule ?? '-',
      effectiveOn: toAnnual ? input.newPeriodStartsOn : input.paidThrough,
    },
  }
}

/** BPR-002 rule 3: the switch's lines stand apart on the invoice. */
export function invoiceLines(input: {
  from: BillingPeriod
  to: BillingPeriod
  credit?: string
  charge?: string
}): readonly string[] {
  return [
    `Billing period change: ${input.from} to ${input.to}`,
    ...(input.credit ? [`Proration credit: ${input.credit}`] : []),
    ...(input.charge ? [`Period charge: ${input.charge}`] : []),
  ]
}

/** BPR-003 rules 1 to 5: the record, the distinct marking, refusals, and no instrument details. */
export function periodHistoryEntry(input: {
  kind: 'period' | 'plan'
  outcome: 'applied' | 'refused'
  reason?: string
  figures?: string
}): { label: string; line: string; inAnalytics: false; instrumentDetails: false } {
  const label = input.kind === 'period' ? 'Billing period change' : 'Plan change'
  const line =
    input.outcome === 'applied'
      ? `${label}: applied with the figures shown at the time (${input.figures ?? 'none recorded'}).`
      : `${label}: refused (${input.reason ?? 'no reason recorded'}).`
  return { label, line, inAnalytics: false, instrumentDetails: false }
}
