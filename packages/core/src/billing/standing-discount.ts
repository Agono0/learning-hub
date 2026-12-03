/**
 * A standing discount on a workspace (DSC-001 to DSC-003, spec 15.69).
 *
 * The discount a team member attaches to one workspace directly - the nonprofit
 * rate, the grandfathered price - with no code and no expiry unless one is
 * stated. It is the opposite shape to a customer-redeemed code: team-applied,
 * indefinite by default, and exactly the thing that gets forgotten, so its rules
 * are about visibility and review.
 *
 * The rules this module holds:
 *
 * - The discount states its kind (percent or fixed amount), its value, a written
 *   reason and an optional end date (rule 1). "Special pricing" with no recorded
 *   reason is a favour nobody can defend at renewal time.
 * - The act is team-only and writes the audit view with actor, time and terms
 *   (rule 2): a discount is revenue given away and the giver must be on the
 *   record.
 * - The owner sees it on their billing screen with its reason and end date
 *   (rule 3).
 * - One standing discount per workspace at a time: attaching a second replaces
 *   the first with both on the record (rule 4), because two discounts stacking
 *   silently is a pricing bug dressed as generosity.
 * - A discount never changes the entitlement set (rule 5): price and features are
 *   separate axes.
 */

export const DISCOUNT_KINDS = ['percent', 'fixed'] as const
export type DiscountKind = (typeof DISCOUNT_KINDS)[number]

/** A percent discount above this is a data-entry mistake, not a gift. */
export const MAX_PERCENT = 100

export interface DiscountTerms {
  kind: DiscountKind
  /** Percent (1-100) or a fixed amount in minor units. */
  value: number
  reason: string
  endsAt: string | null
}

export type AttachDiscountDecision =
  | {
      ok: true
      terms: DiscountTerms
      replaces: DiscountTerms | null
      audit: {
        action: 'discount.attached' | 'discount.replaced'
        actorId: string
        terms: DiscountTerms
        replacedTerms: DiscountTerms | null
      }
      /** Rule 5: the entitlement set is untouched. */
      changesEntitlements: false
      /** Rule 3. */
      visibleToOwner: true
      event: 'discount.attached' | 'discount.replaced'
    }
  | { ok: false; reason: string }

/** Attach a standing discount. Team-only (rule 2), one at a time (rule 4). */
export function attachDiscount(input: {
  actorIsTeam: boolean
  actorId: string
  current: DiscountTerms | null
  next: DiscountTerms
  today: string
}): AttachDiscountDecision {
  if (!input.actorIsTeam) {
    return {
      ok: false,
      reason: 'a standing discount is attached by our team, not from the workspace',
    }
  }
  const { kind, value, reason, endsAt } = input.next
  if (kind !== 'percent' && kind !== 'fixed') {
    return { ok: false, reason: 'state whether the discount is a percent or a fixed amount' }
  }
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, reason: 'a discount needs a value above zero' }
  }
  if (kind === 'percent' && value > MAX_PERCENT) {
    return { ok: false, reason: `a percent discount cannot exceed ${MAX_PERCENT}` }
  }
  if (kind === 'fixed' && !Number.isInteger(value)) {
    return { ok: false, reason: 'a fixed discount is stated in whole minor units' }
  }
  if (reason.trim() === '') {
    return { ok: false, reason: 'a discount needs its written reason on the record' }
  }
  if (endsAt !== null && !/^\d{4}-\d{2}-\d{2}$/.test(endsAt)) {
    return { ok: false, reason: 'an end date must be a calendar day (YYYY-MM-DD)' }
  }
  if (endsAt !== null && endsAt <= input.today) {
    return { ok: false, reason: 'an end date must be in the future; end the discount instead' }
  }
  const replaces = input.current
  return {
    ok: true,
    terms: { kind, value, reason: reason.trim(), endsAt },
    replaces,
    audit: {
      action: replaces === null ? 'discount.attached' : 'discount.replaced',
      actorId: input.actorId,
      terms: { kind, value, reason: reason.trim(), endsAt },
      replacedTerms: replaces,
    },
    changesEntitlements: false,
    visibleToOwner: true,
    event: replaces === null ? 'discount.attached' : 'discount.replaced',
  }
}

/**
 * What a discount takes off one invoice's net amount. A fixed discount never
 * takes an invoice below zero, and a percent discount rounds down to the minor
 * unit so we never bill a fraction of a cent.
 */
export function discountAmountMinor(input: {
  terms: DiscountTerms | null
  netMinor: number
  today: string
}): { amountMinor: number; active: boolean; reason: string } {
  const terms = input.terms
  if (terms === null) return { amountMinor: 0, active: false, reason: 'no standing discount' }
  if (terms.endsAt !== null && input.today > terms.endsAt) {
    return { amountMinor: 0, active: false, reason: `ended on ${terms.endsAt}` }
  }
  const amount =
    terms.kind === 'percent'
      ? Math.floor((input.netMinor * terms.value) / 100)
      : Math.min(terms.value, input.netMinor)
  return { amountMinor: amount, active: true, reason: terms.reason }
}

export type EndDiscountDecision =
  | {
      ok: true
      endedAt: string
      audit: { action: 'discount.ended'; actorId: string; reason: string }
      /** Ending applies forward: invoices already issued keep their discount. */
      appliesToFutureInvoicesOnly: true
    }
  | { ok: false; reason: string }

/** End a standing discount with a reason (DSC-003). */
export function endDiscount(input: {
  actorIsTeam: boolean
  actorId: string
  current: DiscountTerms | null
  reason: string
  today: string
}): EndDiscountDecision {
  if (!input.actorIsTeam) return { ok: false, reason: 'ending a discount is a team act' }
  if (input.current === null) return { ok: false, reason: 'there is no standing discount to end' }
  if (input.reason.trim() === '')
    return { ok: false, reason: 'ending a discount needs a written reason' }
  return {
    ok: true,
    endedAt: input.today,
    audit: { action: 'discount.ended', actorId: input.actorId, reason: input.reason.trim() },
    appliesToFutureInvoicesOnly: true,
  }
}

/** Rule 3: the owner-facing line, in plain words. */
export function ownerDiscountLine(input: { terms: DiscountTerms | null }): string | null {
  if (input.terms === null) return null
  const amount =
    input.terms.kind === 'percent' ? `${input.terms.value}%` : (input.terms.value / 100).toFixed(2)
  const until = input.terms.endsAt === null ? 'with no end date' : `until ${input.terms.endsAt}`
  return `${amount} off: ${input.terms.reason}, ${until}.`
}
