/**
 * The step-up gate in front of every billing write that changes money state (PRM-351, B3).
 *
 * One gate, three routes: `settlements/route.ts` marks and reverses a settlement, `records/route.ts`
 * voids and corrects an invoice, and `subscription/route.ts` cancels, pauses, uncancels or resumes
 * the subscription (SUB-1) - every one of those moves when the next charge lands. Keeping the check in one module is what stops the next money write
 * from being written without it, and it is why the four action names live here rather than as string
 * literals at each call site.
 *
 * The check is server-side and reads the session the request itself carries. A client cannot claim a
 * proof: rows are only ever written by `/api/auth/step-up`, which refuses every request until a
 * credential can be verified, so in this build no proof can appear and every money write below is
 * refused. `confirmed` in a body stays the owner's explicit yes on the screen; it is not identity.
 *
 * SERVER-only (imports @learning-hub/db), like ./workspace.
 */
import { stepUpDecision, type StepUpDecision } from '@learning-hub/core/auth/index'
import type { LearningHubDB } from '@learning-hub/db/client'
import { checkStepUp } from '@learning-hub/db/repos/step-up'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { ApiError } from '@/lib/api'
import type { Principal } from '@learning-hub/core/auth/principal'

/** The money writes that need a fresh proof. Each one is its own key in the proof store. */
export const MONEY_STEP_UP = {
  settle: 'billing.settle',
  reverse: 'billing.reverse',
  void: 'billing.void',
  correct: 'billing.correct',
  /** SUB-1: cancel, pause, uncancel and resume all move when money next moves. */
  subscription: 'billing.subscription',
} as const

export type MoneyStepUpAction = (typeof MONEY_STEP_UP)[keyof typeof MONEY_STEP_UP]

/** The refusal code each screen turns into its own "prove it is you" line. */
export const MONEY_STEP_UP_CODES = {
  settlements: 'billing.settlements.step_up_required',
  records: 'billing.records.step_up_required',
  subscription: 'billing.subscription.step_up_required',
} as const

export type MoneyProof = StepUpDecision & {
  action: string
  satisfiedBy: 'proof' | 'device' | null
}

const REFUSAL_TEXT = 'Prove it is you before this changes what an invoice says'

/**
 * The gate itself. It never softens: a session without a fresh proof for this exact action is
 * refused here, so a client that skipped the dialog gets the same answer as one that never had it.
 *
 * `via: 'in_process'` is the native hub's own device mark, which no network client can send, so the
 * device owner in their own webview passes with the proof recorded as the device rather than a
 * session proof. A key (`via: 'api_key'`) never passes: a stored key is exactly the credential that
 * must not be able to mark an invoice paid.
 */
export function requireMoneyProof(
  principal: Principal,
  action: MoneyStepUpAction,
  code: string,
): MoneyProof {
  if (principal.via === 'in_process') {
    return {
      ...stepUpDecision({ action, proofs: [], failures: [], nowMs: Date.now() }),
      allowed: true,
      reason: null,
      action,
      satisfiedBy: 'device',
    }
  }
  if (!principal.sessionId) {
    throw new ApiError(403, REFUSAL_TEXT, { action, reason: 'no_session' }, code)
  }
  const decision = checkStepUp({ sessionId: principal.sessionId, action })
  if (!decision.allowed) {
    throw new ApiError(403, REFUSAL_TEXT, { ...decision, action }, code)
  }
  return { ...decision, action, satisfiedBy: 'proof' }
}

/**
 * The same answer without the refusal, for the GET that renders the screen: a button that will be
 * refused says so before it is pressed, and the payload carries the session the dialog proves on.
 */
export function moneyProofState(principal: Principal, action: MoneyStepUpAction): MoneyProof {
  if (principal.via === 'in_process') return requireMoneyProof(principal, action, '')
  const decision = principal.sessionId
    ? checkStepUp({ sessionId: principal.sessionId, action })
    : stepUpDecision({ action, proofs: [], failures: [], nowMs: Date.now() })
  return { ...decision, action, satisfiedBy: null }
}

/**
 * The proof that let a write through, on the record. The write's own audit row says who changed
 * what; this one says which step-up action authorized it and how long that proof stood, so "was
 * this proved" is answerable from the audit trail alone.
 *
 * The first argument is the handle the write itself runs on: pass the transaction that makes the
 * change, not the plain database. The change and its proof row then commit or roll back together
 * (PRM-040 rule 5), so a failure while writing the proof cannot leave a change with no proof row,
 * and a change that is refused cannot leave a proof row saying it happened.
 */
export function auditMoneyProof(
  db: LearningHubDB,
  principal: Principal,
  workspaceId: string,
  proof: MoneyProof,
  target: string,
): void {
  appendAuditEvent(db, {
    workspaceId,
    actor: principal.actorId,
    action: 'billing.money.step_up_proved',
    target,
    newValue: {
      action: proof.action,
      satisfiedBy: proof.satisfiedBy,
      minutesLeft: proof.minutesLeft ?? null,
    },
  })
}
