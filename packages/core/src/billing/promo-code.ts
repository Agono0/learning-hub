/**
 * Promo codes (PCM-001 to PCM-003, spec 15.67).
 *
 * A code is a stated offer with stated limits. Validation gives each failure its own reason; one code per
 * subscription at a time; a code changes only price or period, never entitlements; a used code is frozen.
 * Pure; the price shown is computed here, not stored. Amounts are integer minor units.
 */

export type PromoOffer =
  | { kind: 'percent'; percent: number }
  | { kind: 'fixed'; amountMinor: number }
  | { kind: 'free-period'; periods: number }

export interface PromoCode {
  code: string
  offer: PromoOffer
  eligiblePlans: readonly string[]
  /**
   * Last instant the code can be redeemed. Required, and `missingIssueTerms` is why: a code with no
   * end date is one nobody can stop by time, and `decideRevoke` has one lever fewer for no benefit.
   * An evergreen offer carries a far-future date, which is a decision someone makes rather than a
   * field nobody filled.
   */
  expiresAt: string
  perCustomerLimit: number
  totalLimit: number | null
  redemptions: number
  revokedAt: string | null
  revokedReason: string | null
}

export type PromoRefusal =
  'unknown' | 'revoked' | 'expired' | 'ineligible-plan' | 'customer-limit' | 'exhausted'

const REFUSAL_TEXT: Record<PromoRefusal, string> = {
  unknown: 'That code does not exist.',
  revoked: 'That code has been withdrawn.',
  expired: 'That code has expired.',
  'ineligible-plan': 'That code does not apply to the selected plan.',
  'customer-limit': 'You have already used that code the allowed number of times.',
  exhausted: 'That code has been fully redeemed.',
}

export function refusalText(r: PromoRefusal): string {
  return REFUSAL_TEXT[r]
}

/** Run at entry and again at confirmation; each failure has its own stated reason (PCM-001 rule 2). */
export function validatePromo(
  code: PromoCode | null,
  ctx: { planId: string; now: string; customerRedemptions: number },
): { ok: true } | { ok: false; refusal: PromoRefusal; message: string } {
  const fail = (refusal: PromoRefusal) => ({
    ok: false as const,
    refusal,
    message: REFUSAL_TEXT[refusal],
  })
  if (!code) return fail('unknown')
  if (code.revokedAt) return fail('revoked')
  // No null branch: since migration 798 the column is NOT NULL and issuance requires a date, so a
  // code without one cannot exist. This is not the rule about unwired code - that rule protects a
  // feature that should ship, and this is a condition the schema makes impossible.
  if (new Date(ctx.now).getTime() > new Date(code.expiresAt).getTime()) return fail('expired')
  if (!code.eligiblePlans.includes(ctx.planId)) return fail('ineligible-plan')
  if (ctx.customerRedemptions >= code.perCustomerLimit) return fail('customer-limit')
  if (code.totalLimit !== null && code.redemptions >= code.totalLimit) return fail('exhausted')
  return { ok: true }
}

export interface PricedLine {
  grossMinor: number
  discountMinor: number
  netMinor: number
  code: string
  /** The free-period offer prices whole periods at zero. */
  freePeriodsLeft?: number
}

/** The line shown before confirmation: gross, discount and net as three figures, naming the code. */
export function priceWithCode(grossMinor: number, code: PromoCode, periodIndex = 0): PricedLine {
  if (!Number.isInteger(grossMinor) || grossMinor < 0)
    throw new RangeError('gross must be a non-negative integer')
  let discount = 0
  let freeLeft: number | undefined
  switch (code.offer.kind) {
    case 'percent':
      discount = Math.round((grossMinor * code.offer.percent) / 100)
      break
    case 'fixed':
      discount = Math.min(grossMinor, code.offer.amountMinor)
      break
    case 'free-period':
      freeLeft = Math.max(0, code.offer.periods - periodIndex)
      discount = freeLeft > 0 ? grossMinor : 0
      break
  }
  discount = Math.min(discount, grossMinor)
  return {
    grossMinor,
    discountMinor: discount,
    netMinor: grossMinor - discount,
    code: code.code,
    freePeriodsLeft: freeLeft,
  }
}

/** One code per subscription: a second replaces the first, shown, never stacked (rule 4). */
export function applyCode<T extends { code: string }>(
  current: T | null,
  next: T,
): { active: T; replaced: T | null } {
  return { active: next, replaced: current && current.code !== next.code ? current : null }
}

/** Removing a code mid-run leaves issued invoices alone; the next one is at the true price (PCM-002 rule 4). */
export function priceAfterRemoval(grossMinor: number): Omit<PricedLine, 'code'> & { code: null } {
  return { grossMinor, discountMinor: 0, netMinor: grossMinor, code: null }
}

export interface CodeIssue {
  code: string
  offer: PromoOffer | null
  eligiblePlans: readonly string[]
  perCustomerLimit: number | null
  expiresAt: string | null
  issuedBy: string | null
}

/** Issuance needs every term filled and a named issuer (PCM-003 rule 1). */
export function missingIssueTerms(i: CodeIssue): string[] {
  const missing: string[] = []
  if (!i.offer) missing.push('offer')
  if (i.eligiblePlans.length === 0) missing.push('eligiblePlans')
  if (i.perCustomerLimit === null) missing.push('perCustomerLimit')
  if (i.expiresAt === null) missing.push('expiresAt')
  if (!i.issuedBy) missing.push('issuedBy')
  return missing
}

/** A code with a redemption is frozen: no edit, re-open or delete. An unused code can be revoked. */
export function canEditCode(code: Pick<PromoCode, 'redemptions'>): boolean {
  return code.redemptions === 0
}

export function decideRevoke(code: PromoCode, reason: string): { ok: boolean; reason?: string } {
  if (code.revokedAt) return { ok: false, reason: 'already revoked' }
  if (reason.trim().length === 0)
    return { ok: false, reason: 'a revocation needs a recorded reason' }
  return { ok: true }
}
