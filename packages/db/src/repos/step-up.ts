/**
 * Step-up proofs (PRM-351 to PRM-353). The rules live in `@learning-hub/core/auth`; this file
 * stores proofs and failures and answers the one question the route layer asks: may this action
 * go ahead, and if not, why.
 *
 * As built: no sign-in exists yet, so `sessionId` is whatever session id the caller has. The
 * tables hold real rows today, which is what lets the lock survive a reload.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  STEP_UP_FAILURE_WINDOW_MINUTES,
  recordStepUpFailure as applyFailure,
  stepUpDecision,
  type StepUpDecision,
  type StepUpFailure,
  type StepUpProof,
} from '@learning-hub/core/auth/index'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { stepUpFailures, stepUpProofs } from '../schema'

const MINUTE_MS = 60_000

function newId(): string {
  return crypto.randomUUID()
}

/** Record a proof that just succeeded. */
export function recordStepUpProof(
  input: { sessionId: string; action: string; method: string },
  opts: { db?: LearningHubDB; now?: string; id?: string } = {},
): StepUpProof {
  const db = opts.db ?? getDb()
  const at = opts.now ?? new Date().toISOString()
  const row = {
    id: opts.id ?? newId(),
    sessionId: input.sessionId,
    action: input.action,
    method: input.method,
    at,
  }
  db.insert(stepUpProofs).values(row).run()
  return {
    sessionId: row.sessionId,
    action: row.action as StepUpProof['action'],
    method: row.method,
    at,
  }
}

/** Proofs for one session, newest first. */
export function listStepUpProofs(
  sessionId: string,
  opts: { db?: LearningHubDB } = {},
): StepUpProof[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(stepUpProofs)
    .where(eq(stepUpProofs.sessionId, sessionId))
    .orderBy(desc(stepUpProofs.at))
    .all()
    .map((row) => ({
      sessionId: row.sessionId,
      action: row.action as StepUpProof['action'],
      method: row.method,
      at: row.at,
    }))
}

/**
 * Failures that still matter, meaning the ones inside the window the lock is counted over. Older
 * rows are kept for the record but never consulted.
 */
export function listStepUpFailures(
  sessionId: string,
  opts: { db?: LearningHubDB; now?: string } = {},
): StepUpFailure[] {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const since = new Date(Date.parse(now) - STEP_UP_FAILURE_WINDOW_MINUTES * MINUTE_MS).toISOString()
  return db
    .select()
    .from(stepUpFailures)
    .where(eq(stepUpFailures.sessionId, sessionId))
    .orderBy(desc(stepUpFailures.at))
    .all()
    .filter((row) => row.at >= since)
    .map((row) => ({
      sessionId: row.sessionId,
      action: row.action as StepUpFailure['action'],
      at: row.at,
    }))
}

/** Whether a sensitive action may go ahead for this session right now. */
export function checkStepUp(
  input: { sessionId: string; action: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): StepUpDecision {
  const now = opts.now ?? new Date().toISOString()
  return stepUpDecision({
    action: input.action,
    sessionId: input.sessionId,
    proofs: listStepUpProofs(input.sessionId, opts),
    failures: listStepUpFailures(input.sessionId, { ...opts, now }),
    nowMs: Date.parse(now),
  })
}

/**
 * Record a failed proof and say whether it was the one that locked the action. The lock is about
 * the action, so the session and every other action keep working (PRM-351 rule 3).
 */
export function recordStepUpFailure(
  input: { sessionId: string; action: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): { attemptsLeft: number; lockedUntil: string | null } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  if (!input.sessionId || !input.action)
    throw new ValidationError('sessionId and action are required')
  const result = applyFailure({
    failures: listStepUpFailures(input.sessionId, { db, now }),
    action: input.action,
    sessionId: input.sessionId,
    nowMs: Date.parse(now),
  })
  db.insert(stepUpFailures)
    .values({ id: newId(), sessionId: input.sessionId, action: input.action, at: now })
    .run()
  const decision = checkStepUp(input, { db, now })
  return {
    attemptsLeft: result.lockedUntil ? 0 : decision.attemptsLeft,
    lockedUntil: result.lockedUntil,
  }
}

/** Clear the failures for an action after a success, so one slip does not count against the next. */
export function clearStepUpFailures(
  input: { sessionId: string; action: string },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.delete(stepUpFailures)
    .where(
      and(eq(stepUpFailures.sessionId, input.sessionId), eq(stepUpFailures.action, input.action)),
    )
    .run()
}
