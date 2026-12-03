/**
 * Approving a plan change (PLC-001 to PLC-003, spec 15.36).
 *
 * The two-key case: a member who needs a bigger plan asks, and the owner who pays decides, with the
 * money facts stated before anyone commits.
 *
 * The rules this module holds:
 *
 * - The at-the-wall state offers "ask the owner" beside its other paths, for members who cannot change
 *   the plan themselves, with the roles that can ask and approve stated (rule 1).
 * - The ask names the limit that fired, the member's one-line reason and the plan that would lift it,
 *   with the price difference from the billing path's own numbers (rule 2): the owner reads a decision,
 *   not a vague wish.
 * - The ask goes to the owners and to the billing contact, and it is a task in the owner's list, not
 *   only an email (rule 3).
 * - A member has at most one open ask per limit; asking again updates the reason (rule 4).
 * - The ask never promises: the owner decides, and the price is the current one (rule 5).
 *
 * Convergence: `billing/plan-requests` is the one implementation of the ask-and-decide rules - the
 * limit and plan that must exist, the reason and its length, one open ask per limit, the expiry, who may
 * decide and when a decline needs a note. This module is the surface-facing shape the billing screen
 * reads: it carries the price difference and the delivery facts and delegates every rule to that
 * module, so the screen, the route and the store cannot disagree. Both entries stay.
 */
import {
  PLAN_REQUEST_DECIDE_CAPABILITY,
  PLAN_REQUEST_TTL_DAYS,
  decideAsk as decideRequestAsk,
  decideOutcome as decideRequestOutcome,
} from './plan-requests'

export const PLAN_CHANGE_ROLES = { canAsk: ['member', 'admin'], canApprove: ['owner'] } as const

/** The decision capability is the one `billing/plan-requests` names, not a second string. */
export const PLAN_CHANGE_DECIDE_CAPABILITY = PLAN_REQUEST_DECIDE_CAPABILITY

/** How long an ask stays open, from the one place that states it. */
export const PLAN_CHANGE_TTL_DAYS = PLAN_REQUEST_TTL_DAYS

export type AskDecision =
  | {
      ok: true
      request: {
        limitId: string
        reason: string
        targetPlan: string
        priceDifferenceMinor: number
        currency: string
      }
      /** Rule 3. */
      deliveredTo: { owners: true; billingContact: boolean; asTask: true }
      /** Rule 4. */
      updatesExistingAsk: boolean
      /** Rule 5. */
      promisesNothing: true
      statesPriceCanChange: true
      audit: { action: 'billing.plan_change.requested'; actorId: string; limitId: string }
    }
  | { ok: false; reason: string }

/** A member asks for a plan that lifts the limit that blocked them. */
export function askForPlanChange(input: {
  actorRole: 'member' | 'admin' | 'owner' | 'billing-contact'
  actorId: string
  limitId: string
  reason: string
  targetPlan: string
  priceDifferenceMinor: number
  currency: string
  hasBillingContact: boolean
  openAskForSameLimit: boolean
  /** The plan the workspace is on, when the caller knows it; the upgrade check uses it. */
  currentPlan?: string
  now?: string
}): AskDecision {
  if (!(PLAN_CHANGE_ROLES.canAsk as readonly string[]).includes(input.actorRole)) {
    return {
      ok: false,
      reason: 'the owner already changes the plan; the ask is for members who cannot',
    }
  }
  // Every rule about the ask itself belongs to `billing/plan-requests`.
  const verdict = decideRequestAsk({
    limitKey: input.limitId,
    reason: input.reason,
    planTo: input.targetPlan,
    currentPlan: input.currentPlan ?? '',
    existingOpen: input.openAskForSameLimit ? { id: 'open' } : null,
    now: input.now ?? new Date().toISOString(),
  })
  if (!verdict.ok) return { ok: false, reason: verdict.message }
  if (!Number.isFinite(input.priceDifferenceMinor)) {
    return { ok: false, reason: 'the ask states the price difference from the current price book' }
  }
  return {
    ok: true,
    request: {
      limitId: input.limitId,
      reason: verdict.reason,
      targetPlan: input.targetPlan,
      priceDifferenceMinor: input.priceDifferenceMinor,
      currency: input.currency,
    },
    deliveredTo: { owners: true, billingContact: input.hasBillingContact, asTask: true },
    updatesExistingAsk: verdict.action === 'update',
    promisesNothing: true,
    statesPriceCanChange: true,
    audit: {
      action: 'billing.plan_change.requested',
      actorId: input.actorId,
      limitId: input.limitId,
    },
  }
}

export type ApproveDecision =
  | {
      ok: true
      state: 'approved'
      /** The change itself is the upgrade flow's, unchanged. */
      runsUpgradeFlow: true
      money: { priceDifferenceMinor: number; currency: string }
      tellsRequester: true
      audit: { action: 'billing.plan_change.approved'; actorId: string }
    }
  | { ok: false; reason: string }

/** The owner decides. Only the owner approves; a decline is a decision too, and it carries a note. */
export function decideAsk(input: {
  actorRole: 'owner' | 'admin' | 'member' | 'billing-contact'
  actorId: string
  approve: boolean
  priceDifferenceMinor: number
  currency: string
  /** PLC-002 rule 3: a decline carries a one-line note; the rule is `plan-requests`' own. */
  note?: string
}):
  | ApproveDecision
  | {
      ok: true
      state: 'declined'
      tellsRequester: true
      audit: { action: 'billing.plan_change.declined'; actorId: string }
    } {
  if (!(PLAN_CHANGE_ROLES.canApprove as readonly string[]).includes(input.actorRole)) {
    return { ok: false, reason: 'only the owner approves a plan change' }
  }
  const verdict = decideRequestOutcome({
    request: { state: 'open', memberId: '' },
    deciderId: input.actorId,
    outcome: input.approve ? 'approve' : 'decline',
    note: input.note ?? null,
  })
  if (!verdict.ok) return { ok: false, reason: verdict.message }
  if (!input.approve) {
    return {
      ok: true,
      state: 'declined',
      tellsRequester: true,
      audit: { action: 'billing.plan_change.declined', actorId: input.actorId },
    }
  }
  return {
    ok: true,
    state: 'approved',
    runsUpgradeFlow: true,
    money: { priceDifferenceMinor: input.priceDifferenceMinor, currency: input.currency },
    tellsRequester: true,
    audit: { action: 'billing.plan_change.approved', actorId: input.actorId },
  }
}

/** Rule 5: the member-facing words, and what the owner's view says about price. */
export function askCopy(): { toMember: string; toOwner: string } {
  return {
    toMember: 'Your owner decides. You will see their answer here.',
    toOwner: 'The price shown is the current one and can change before you act.',
  }
}
