/**
 * Asking for proof again before a sensitive action (PRM-351).
 *
 * The list of actions that need a fresh proof is ONE constant, so a new sensitive route cannot
 * forget it (rule 4). A proof lasts five minutes (rule 2), and three failures within ten minutes
 * lock the action for thirty minutes without ending the session (rule 3). This module is pure:
 * the route layer calls `stepUpDecision` before doing the work, and the dialog asks it what to
 * show before the person fills anything in (rule 5).
 */

export const STEP_UP_ACTIONS = [
  'sign-in.change',
  'second-factor.change',
  'workspace.delete',
  'data.export',
  'ownership.transfer',
  'token.write',
  // Money state (B3). Each one is its own action, so a proof for a settlement cannot authorize a
  // void and a proof for a void cannot authorize a settlement: the store keys proofs by action.
  'billing.settle',
  'billing.reverse',
  'billing.void',
  'billing.correct',
  // SUB-1: cancelling, pausing, uncancelling or resuming the subscription moves when the next
  // charge lands, so it is a money write with its own proof key like the other four.
  'billing.subscription',
] as const

export type StepUpAction = (typeof STEP_UP_ACTIONS)[number]

/**
 * The refusal `/api/auth/step-up` answers with until a credential can be verified.
 *
 * A proof row is a security fact the money gate reads later, so it may only be written after
 * something checked the credential it stands for. Nothing in this repo can check one yet: there is
 * no password on file, no stored passkey public key, and no second-factor secret the server holds.
 * So the route records nothing and answers with this code, and the screens match the code to say
 * the true thing instead of showing a field whose answer could only ever be refused.
 */
export const STEP_UP_VERIFICATION_UNAVAILABLE = 'stepup.verification_unavailable'

/** Proposal value: how long one proof stands (rule 2). */
export const STEP_UP_MINUTES = 5
/** Rule 3: failures inside the window lock the action. */
export const STEP_UP_MAX_FAILURES = 3
export const STEP_UP_FAILURE_WINDOW_MINUTES = 10
export const STEP_UP_LOCK_MINUTES = 30

const MINUTE_MS = 60_000

export interface StepUpProof {
  sessionId: string
  action: StepUpAction
  /** 'password' | 'passkey' | 'second-factor'. */
  method: string
  at: string
}

export interface StepUpFailure {
  sessionId: string
  action: StepUpAction
  at: string
}

export function isStepUpAction(action: string): action is StepUpAction {
  return (STEP_UP_ACTIONS as readonly string[]).includes(action)
}

/** Rule 1 and rule 4: the requirement is a property of the action, not of a route. */
export function requiresStepUp(action: string): boolean {
  return isStepUpAction(action)
}

/** A proof stands for five minutes and only for the action it was given for. */
export function proofIsFresh(proof: StepUpProof, action: string, nowMs: number): boolean {
  if (proof.action !== action) return false
  const at = Date.parse(proof.at)
  if (!Number.isFinite(at)) return false
  const age = nowMs - at
  return age >= 0 && age < STEP_UP_MINUTES * MINUTE_MS
}

/** Minutes left on the newest valid proof, or null when there is none. */
export function proofMinutesLeft(proof: StepUpProof, action: string, nowMs: number): number | null {
  if (!proofIsFresh(proof, action, nowMs)) return null
  const left = STEP_UP_MINUTES * MINUTE_MS - (nowMs - Date.parse(proof.at))
  return Math.max(1, Math.ceil(left / MINUTE_MS))
}

export interface StepUpDecision {
  required: boolean
  allowed: boolean
  /** Why it is refused, as a message key suffix: no_proof, stale_proof or locked. */
  reason: 'no_proof' | 'stale_proof' | 'locked' | null
  minutesLeft: number | null
  lockedUntil: string | null
  /** Failures still allowed before the action locks. */
  attemptsLeft: number
}

/**
 * Whether this action may proceed (rules 2 and 3). A lock is about the action, never the session,
 * so the person stays signed in and everything else keeps working.
 */
export function stepUpDecision(input: {
  action: string
  proofs: readonly StepUpProof[]
  failures: readonly StepUpFailure[]
  nowMs: number
  sessionId?: string
}): StepUpDecision {
  if (!requiresStepUp(input.action)) {
    return {
      required: false,
      allowed: true,
      reason: null,
      minutesLeft: null,
      lockedUntil: null,
      attemptsLeft: STEP_UP_MAX_FAILURES,
    }
  }
  const action = input.action as StepUpAction
  const windowStart = input.nowMs - STEP_UP_FAILURE_WINDOW_MINUTES * MINUTE_MS
  const recent = input.failures
    .filter(
      (f) =>
        f.action === action &&
        (input.sessionId === undefined || f.sessionId === input.sessionId) &&
        Date.parse(f.at) >= windowStart,
    )
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))

  const lockedUntil = lockUntil(recent, input.nowMs)
  if (lockedUntil) {
    return {
      required: true,
      allowed: false,
      reason: 'locked',
      minutesLeft: null,
      lockedUntil,
      attemptsLeft: 0,
    }
  }

  const proofs = input.proofs
    .filter((p) => input.sessionId === undefined || p.sessionId === input.sessionId)
    .filter((p) => p.action === action)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  const newest = proofs[0]
  const minutesLeft = newest ? proofMinutesLeft(newest, action, input.nowMs) : null
  if (newest && minutesLeft !== null) {
    return {
      required: true,
      allowed: true,
      reason: null,
      minutesLeft,
      lockedUntil: null,
      attemptsLeft: Math.max(0, STEP_UP_MAX_FAILURES - recent.length),
    }
  }
  return {
    required: true,
    allowed: false,
    reason: newest ? 'stale_proof' : 'no_proof',
    minutesLeft: null,
    lockedUntil: null,
    attemptsLeft: Math.max(0, STEP_UP_MAX_FAILURES - recent.length),
  }
}

/**
 * When the lock ends, if it is on. The failure that reaches the limit starts a thirty minute lock
 * (rule 3), so the wait is counted from that moment and not from the first of the three.
 */
function lockUntil(recent: readonly StepUpFailure[], nowMs: number): string | null {
  if (recent.length < STEP_UP_MAX_FAILURES) return null
  const third = recent[0]!
  const until = Date.parse(third.at) + STEP_UP_LOCK_MINUTES * MINUTE_MS
  if (!Number.isFinite(until) || nowMs >= until) return null
  return new Date(until).toISOString()
}

/** Add a failure and say whether it was the one that locked the action. */
export function recordStepUpFailure(input: {
  failures: readonly StepUpFailure[]
  action: string
  sessionId: string
  nowMs: number
}): { failures: StepUpFailure[]; lockedUntil: string | null } {
  const failures = [
    ...input.failures,
    {
      sessionId: input.sessionId,
      action: input.action as StepUpAction,
      at: new Date(input.nowMs).toISOString(),
    },
  ]
  const windowStart = input.nowMs - STEP_UP_FAILURE_WINDOW_MINUTES * MINUTE_MS
  const recent = failures
    .filter((f) => f.action === input.action && Date.parse(f.at) >= windowStart)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  return { failures, lockedUntil: lockUntil(recent, input.nowMs) }
}

/**
 * Rule 5: the screen says proof is needed before the form is filled, so this is the sentence it
 * shows, as a message key.
 */
export function stepUpPromptKey(action: string): string {
  return requiresStepUp(action) ? `stepup.prompt.${action}` : 'stepup.prompt.none'
}
