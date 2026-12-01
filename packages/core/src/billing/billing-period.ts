/**
 * Changing the billing period (BPR-001 to BPR-003, spec 15.41).
 *
 * Switching between monthly and annual paying: what it costs, when it bites, and
 * what the invoice says. The proration arithmetic belongs to the billing provider
 * path; this module quotes its outcomes and never recomputes them.
 *
 * The rules this module holds:
 *
 * - The pre-switch panel shows the current period, the target period, the target's
 *   price from the current price book, the proration figure from the billing path
 *   and the date the new period starts (rule 1).
 * - Monthly to annual shows the credit for unused monthly time and the annual
 *   charge as two lines (rule 2): one merged number hides the arithmetic the owner
 *   is agreeing to.
 * - Annual to monthly shows what happens to the unused annual remainder, in words,
 *   before the confirm (rule 3): that direction is where the regret lives.
 * - The panel says the plan itself is unchanged (rule 4).
 * - The switch needs billing authority, and the billing contact is told when
 *   someone else makes it (rule 5).
 */

export const BILLING_PERIODS = ['monthly', 'annual'] as const
export type BillingPeriod = (typeof BILLING_PERIODS)[number]

export interface PeriodSwitchPanel {
  from: BillingPeriod
  to: BillingPeriod
  /** Both lines, never merged (rule 2). */
  lines: Array<{ label: string; amountMinor: number; direction: 'credit' | 'charge' }>
  newAmountMinor: number
  currency: string
  newPeriodStartsOn: string
  planUnchanged: true
  planUnchangedLine: string
  statesProrationSource: 'billing-provider-path'
  recomputesProration: false
}

export type PeriodSwitchDecision =
  | {
      ok: true
      panel: PeriodSwitchPanel
      /** Rule 5. */
      notifiesBillingContact: boolean
      audit: { action: 'billing.period.changed'; from: BillingPeriod; to: BillingPeriod }
    }
  | { ok: false; reason: string }

/**
 * Build the pre-switch panel and decide the switch. `proration` is the billing
 * path's own answer: the credit for unused time in the old period and the charge
 * for the new one, both in minor units.
 */
export function decidePeriodSwitch(input: {
  actorRole: 'owner' | 'billing-contact' | 'admin' | 'member'
  actorId: string
  actorIsBillingContact: boolean
  from: BillingPeriod
  to: BillingPeriod
  newAmountMinor: number
  currency: string
  newPeriodStartsOn: string
  proration: { creditMinor: number; chargeMinor: number; annualRemainderNote: string | null }
}): PeriodSwitchDecision {
  if (input.actorRole !== 'owner' && input.actorRole !== 'billing-contact') {
    return { ok: false, reason: 'changing the billing period is a billing act' }
  }
  if (input.from === input.to) {
    return { ok: false, reason: 'that is already the billing period' }
  }
  if (!Number.isInteger(input.newAmountMinor) || input.newAmountMinor <= 0) {
    return { ok: false, reason: 'the price book has no price for the target period' }
  }
  const lines: PeriodSwitchPanel['lines'] = []
  if (input.from === 'monthly' && input.to === 'annual') {
    lines.push({
      label: 'Credit for unused monthly time',
      amountMinor: input.proration.creditMinor,
      direction: 'credit',
    })
    lines.push({
      label: 'Annual charge',
      amountMinor: input.proration.chargeMinor,
      direction: 'charge',
    })
  } else {
    lines.push({
      label: 'Unused annual time',
      amountMinor: input.proration.creditMinor,
      direction: 'credit',
    })
    lines.push({
      label: 'Monthly charge',
      amountMinor: input.proration.chargeMinor,
      direction: 'charge',
    })
  }
  return {
    ok: true,
    panel: {
      from: input.from,
      to: input.to,
      lines,
      newAmountMinor: input.newAmountMinor,
      currency: input.currency,
      newPeriodStartsOn: input.newPeriodStartsOn,
      planUnchanged: true,
      planUnchangedLine: 'Your plan is unchanged. Only how often you are billed changes.',
      statesProrationSource: 'billing-provider-path',
      recomputesProration: false,
    },
    notifiesBillingContact: !input.actorIsBillingContact,
    audit: { action: 'billing.period.changed', from: input.from, to: input.to },
  }
}

/** Rule 3: the annual-to-monthly line, in words, before the confirm. */
export function annualToMonthlyNote(input: { annualRemainderNote: string | null }): string {
  return (
    input.annualRemainderNote ??
    'The unused part of your annual period is handled by the billing provider and stated on your next invoice.'
  )
}
