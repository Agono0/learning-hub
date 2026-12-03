/**
 * Plan-change requests (spec 15.36, PLC-001 to PLC-003).
 *
 * A member who hits a plan limit asks the owner for a bigger plan. The owner decides with the money
 * facts in front of them, and approval hands off to the ordinary change flow: nothing here changes a
 * plan or computes money. Pure decisions only; the repo in `packages/db` stores rows and writes the
 * audit entry in the same transaction.
 */
import { getLimit } from '../plans/limits'
import { PLAN_IDS, type PlanId } from '../plans/resolve'

export const PLAN_REQUEST_STATES = ['open', 'approved', 'declined', 'expired', 'moot'] as const
export type PlanRequestState = (typeof PLAN_REQUEST_STATES)[number]

/** An open ask lapses after this many days, with both sides told (PLC-002 rule 4). Proposal. */
export const PLAN_REQUEST_TTL_DAYS = 14
export const PLAN_REQUEST_REASON_MAX = 280
export const PLAN_REQUEST_NOTE_MAX = 280

/** Any active member may ask; this capability is the one that may decide (PLC-001 rule 1, PLC-002). */
export const PLAN_REQUEST_DECIDE_CAPABILITY = 'billing.manage'

/**
 * Money facts as read from the billing system at the moment they are shown (PLC-002 rule 1). Prices are
 * never written in the spec (PLN-005), so every field is nullable: while no billing system supplies a
 * number the ask says "price not available" instead of inventing one.
 */
export interface PriceFacts {
  currency: string | null
  /** Decimal places `priceDifferenceMinor` and `prorationMinor` are stored in: 2 for USD, 0 for JPY. */
  currencyExponent: number | null
  priceDifferenceMinor: number | null
  prorationMinor: number | null
  nextInvoiceDate: string | null
}

export const NO_PRICE_FACTS: PriceFacts = {
  currency: null,
  currencyExponent: null,
  priceDifferenceMinor: null,
  prorationMinor: null,
  nextInvoiceDate: null,
}

export interface PlanRequest {
  id: string
  workspaceId: string
  memberId: string
  limitKey: string
  reason: string
  planTo: PlanId
  state: PlanRequestState
  createdAt: string
  updatedAt: string
  expiresAt: string
  decidedBy: string | null
  decidedAt: string | null
  decisionNote: string | null
  /** Price facts as shown to the owner at decision time, frozen (PLC-003 rule 2). */
  decisionFacts: PriceFacts | null
}

export type AskDecision =
  | { ok: true; action: 'create' | 'update'; reason: string; expiresAt: string }
  | {
      ok: false
      code:
        'unknown_limit' | 'unknown_plan' | 'reason_required' | 'reason_too_long' | 'not_an_upgrade'
      message: string
    }

export function cleanText(input: string): string {
  // Collapse whitespace and drop control and bidi-override characters so a note cannot reorder text.
  return input
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function expiryFor(nowIso: string): string {
  return new Date(Date.parse(nowIso) + PLAN_REQUEST_TTL_DAYS * 86_400_000).toISOString()
}

/** Rule 4: one open ask per member per limit. A second ask updates the reason and the clock. */
export function decideAsk(input: {
  limitKey: string
  reason: string
  planTo: string
  currentPlan: string
  existingOpen: Pick<PlanRequest, 'id'> | null
  now: string
}): AskDecision {
  if (!getLimit(input.limitKey)) {
    return { ok: false, code: 'unknown_limit', message: `"${input.limitKey}" is not a plan limit` }
  }
  if (!(PLAN_IDS as readonly string[]).includes(input.planTo)) {
    return { ok: false, code: 'unknown_plan', message: `"${input.planTo}" is not a plan` }
  }
  if (input.planTo === input.currentPlan) {
    return { ok: false, code: 'not_an_upgrade', message: 'the workspace is already on that plan' }
  }
  const reason = cleanText(input.reason)
  if (reason.length === 0) {
    return { ok: false, code: 'reason_required', message: 'say in one line why you need this' }
  }
  if (reason.length > PLAN_REQUEST_REASON_MAX) {
    return { ok: false, code: 'reason_too_long', message: 'keep the reason to one short line' }
  }
  return {
    ok: true,
    action: input.existingOpen ? 'update' : 'create',
    reason,
    expiresAt: expiryFor(input.now),
  }
}

export type DecisionVerdict =
  | { ok: true; note: string | null }
  | {
      ok: false
      code: 'not_open' | 'own_request' | 'note_required' | 'note_too_long'
      message: string
    }

/** PLC-002: only an open ask can be decided; a decline needs a note (rule 3). */
export function decideOutcome(input: {
  request: Pick<PlanRequest, 'state' | 'memberId'>
  deciderId: string
  outcome: 'approve' | 'decline'
  note: string | null | undefined
}): DecisionVerdict {
  if (input.request.state !== 'open') {
    return { ok: false, code: 'not_open', message: `the request is already ${input.request.state}` }
  }
  const note = input.note ? cleanText(input.note) : ''
  if (input.outcome === 'decline' && note.length === 0) {
    return { ok: false, code: 'note_required', message: 'a decline carries a one-line note' }
  }
  if (note.length > PLAN_REQUEST_NOTE_MAX) {
    return { ok: false, code: 'note_too_long', message: 'keep the note to one short line' }
  }
  return { ok: true, note: note.length > 0 ? note : null }
}

export function isExpired(request: Pick<PlanRequest, 'state' | 'expiresAt'>, now: string): boolean {
  return request.state === 'open' && Date.parse(request.expiresAt) <= Date.parse(now)
}

/**
 * Rule 5: an ask whose limit no longer bites closes itself. `stillBiting` is the set of limit keys that
 * are at or over their limit right now, read from the same counters the wall reads (ENT-001).
 */
export function isMoot(
  request: Pick<PlanRequest, 'state' | 'limitKey'>,
  stillBiting: ReadonlySet<string>,
): boolean {
  return request.state === 'open' && !stillBiting.has(request.limitKey)
}

/** Texts carry no promise in either direction (PLC-001 rule 5). Keys, so the UI can translate. */
export const PLAN_REQUEST_COPY = {
  memberAsk: 'plan_request.member_ask',
  ownerPriceCaveat: 'plan_request.owner_price_caveat',
} as const

/** What the member is told after asking: the owner decides, nothing is promised. */
export function memberAskNotice(): { key: string; text: string } {
  return {
    key: PLAN_REQUEST_COPY.memberAsk,
    text: 'Your request was sent to the workspace owner. The owner decides, and nothing changes until they do.',
  }
}

/** What the owner is told about the numbers on the decision screen. */
export function ownerPriceNotice(facts: PriceFacts): { key: string; text: string } {
  const unavailable = facts.priceDifferenceMinor === null
  return {
    key: PLAN_REQUEST_COPY.ownerPriceCaveat,
    text: unavailable
      ? 'No price is available yet. The price is read from billing when you act.'
      : 'This is the current price and it can change before you act.',
  }
}

/** Who may see a request: deciders see all, a member sees their own (PLC-003 rule 4). */
export function canSeeRequest(input: {
  viewerId: string
  viewerCanDecide: boolean
  request: Pick<PlanRequest, 'memberId'>
}): boolean {
  return input.viewerCanDecide || input.viewerId === input.request.memberId
}
