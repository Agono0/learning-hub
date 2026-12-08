/**
 * Test helper (B3): a fresh proof for the money actions, so a suite that exercises a money write
 * gets past the step-up gate the way a person does after proving who they are.
 *
 * The gate reads proofs by session and by action (`checkStepUp`), and `POST /api/auth/step-up`
 * cannot write one yet because nothing in this tree can verify a credential (#3127). So a route
 * suite that means to test the write itself arms the proof here instead of going through the
 * dialog, and a suite that means to test the refusal builds its own session with `sessionOwner`
 * and does not call this.
 *
 * Never import this from application code.
 */
import { getDb } from '@learning-hub/db/client'
import { listUserSessions } from '@learning-hub/db/repos/auth-sessions'
import { recordStepUpProof } from '@learning-hub/db/repos/step-up'
import type { StepUpAction } from '@learning-hub/core/auth/index'

/** The five actions that move money, in the order `STEP_UP_ACTIONS` lists them. */
export const MONEY_STEP_UP_ACTIONS: readonly StepUpAction[] = [
  'billing.settle',
  'billing.reverse',
  'billing.void',
  'billing.correct',
  'billing.subscription',
]

/**
 * Arm every money action for every session this actor holds.
 *
 * Every session rather than the newest one on purpose: `listUserSessions` orders by `lastSeenAt`,
 * and a session minted a moment ago need not sort first, so picking one would arm a session the
 * request does not use and the suite would fail for a reason that has nothing to do with the route.
 */
export function armMoneyStepUp(actorId: string): void {
  const db = getDb()
  const sessions = listUserSessions(actorId, { db })
  if (sessions.length === 0) throw new Error('armMoneyStepUp: this actor has no session to arm')
  for (const session of sessions) {
    for (const action of MONEY_STEP_UP_ACTIONS) {
      recordStepUpProof({ sessionId: session.id, action, method: 'password' }, { db })
    }
  }
}
