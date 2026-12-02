/**
 * The support action catalogue (spec 15.13, SUP-003 to SUP-005).
 *
 * A fixed registry of named actions, each with a precondition the console and the server both run, an audit
 * entry, and a declared undo. There is no free-form database access and no action that reads or writes user
 * content. Grants are time-boxed, per operator, and visible to the owner.
 */

export interface SupportContext {
  workspaceId: string
  hasOwner: boolean
  trialEndsAtMs: number | null
  jobLocked: boolean
  domainVerified: boolean
  staleArchives: number
  nowMs: number
}

export interface SupportAction {
  name: string
  /** What the console shows before the operator confirms. */
  effect: string
  /** A check the console runs to enable the button; the server runs the same check again. */
  precondition: (context: SupportContext) => { ok: true } | { ok: false; why: string }
  /** 'none' means the action is permanent and needs a second confirmation naming the effect. */
  undo: 'available' | 'none'
  /** True for every action: an audit entry is not optional (SUP-003 rule 4). */
  audited: true
}

/** The initial list, exactly as the spec states it (SUP-003 rule 3). */
export const SUPPORT_ACTIONS: readonly SupportAction[] = [
  {
    name: 'extend-trial',
    effect: 'Extends the workspace trial by the stated number of days.',
    precondition: (c) =>
      c.trialEndsAtMs === null
        ? { ok: false, why: 'This workspace is not on a trial.' }
        : { ok: true },
    undo: 'available',
    audited: true,
  },
  {
    name: 'grant-support-credit',
    effect: 'Grants support credit in days to the workspace.',
    precondition: () => ({ ok: true }),
    undo: 'available',
    audited: true,
  },
  {
    name: 'reset-job-lock',
    effect: 'Clears a stuck job lock so the next scheduled run can start.',
    precondition: (c) =>
      c.jobLocked ? { ok: true } : { ok: false, why: 'No job lock is set on this workspace.' },
    undo: 'none',
    audited: true,
  },
  {
    name: 'rerun-retention-kind',
    effect: 'Re-runs one retention kind for this workspace.',
    precondition: () => ({ ok: true }),
    undo: 'none',
    audited: true,
  },
  {
    name: 'resend-domain-verification',
    effect: 'Sends the domain verification check again.',
    precondition: (c) =>
      c.domainVerified ? { ok: false, why: 'This domain is already verified.' } : { ok: true },
    undo: 'none',
    audited: true,
  },
  {
    name: 'clear-stale-archive',
    effect: 'Removes a stale export archive that is past its life.',
    precondition: (c) =>
      c.staleArchives > 0 ? { ok: true } : { ok: false, why: 'No stale archive exists.' },
    undo: 'none',
    audited: true,
  },
  {
    name: 'reassign-ownership',
    effect: 'Reassigns workspace ownership when the last owner account is gone.',
    precondition: (c) =>
      c.hasOwner
        ? { ok: false, why: 'The workspace still has an owner, so ownership cannot be reassigned.' }
        : { ok: true },
    undo: 'none',
    audited: true,
  },
]

/** The registry is a closed list: an action not on it cannot be performed (SUP-003 rule 1). */
export function findAction(name: string): SupportAction | undefined {
  return SUPPORT_ACTIONS.find((a) => a.name === name)
}

/** No action reads or writes content; the set is empty and a test asserts it (rule 7). */
export const CONTENT_ACTIONS: readonly string[] = []

/** A bulk action is not available in the first release (rule 8). */
export function bulkSupported(): false {
  return false
}

export interface ActionAudit {
  action: string
  workspaceId: string
  operatorId: string
  reason: string
  params: Record<string, unknown>
}

export type ActionOutcome =
  | { allowed: true; audit: ActionAudit; undoWindow: 'open' | 'none' }
  | { allowed: false; preconditionFailed: string; recorded: true }

/**
 * Run the server's copy of the precondition. A refusal names the failed check in words the operator can act
 * on, and the attempt is recorded even though nothing changed (SUP-005 rules 1 and 2).
 */
export function attemptAction(input: {
  actionName: string
  context: SupportContext
  operatorId: string
  reason: string
  params?: Record<string, unknown>
}): ActionOutcome {
  const action = findAction(input.actionName)
  if (!action) {
    return {
      allowed: false,
      preconditionFailed: `${input.actionName} is not a support action.`,
      recorded: true,
    }
  }
  const check = action.precondition(input.context)
  if (!check.ok) return { allowed: false, preconditionFailed: check.why, recorded: true }
  return {
    allowed: true,
    undoWindow: action.undo === 'available' ? 'open' : 'none',
    audit: {
      action: action.name,
      workspaceId: input.context.workspaceId,
      operatorId: input.operatorId,
      reason: input.reason,
      params: input.params ?? {},
    },
  }
}

/** A permanent action needs a second confirmation naming its effect (rule 6). */
export function needsSecondConfirmation(action: SupportAction): boolean {
  return action.undo === 'none'
}

/** Grants are time-boxed, per operator, and capped (SUP-004 rules 1 and 6). */
export const MAX_GRANT_MINUTES = 240

export interface Grant {
  operatorId: string
  workspaceId: string
  actionSet: readonly string[]
  reason: string
  endsAtMs: number
  revokedAtMs: number | null
}

export type GrantResult =
  { ok: true; grant: Grant } | { ok: false; reason: string; message: string }

export function createGrant(input: {
  operatorId: string
  workspaceId: string
  actionSet: readonly string[]
  reason: string
  minutes: number
  nowMs: number
}): GrantResult {
  if (input.minutes <= 0 || input.minutes > MAX_GRANT_MINUTES) {
    return {
      ok: false,
      reason: 'beyond-max-duration',
      message: `A grant lasts between 1 and ${MAX_GRANT_MINUTES} minutes.`,
    }
  }
  const content = input.actionSet.filter((a) => CONTENT_ACTIONS.includes(a))
  if (content.length > 0) {
    return { ok: false, reason: 'content-scope', message: 'A grant never unlocks content access.' }
  }
  return {
    ok: true,
    grant: {
      operatorId: input.operatorId,
      workspaceId: input.workspaceId,
      actionSet: input.actionSet,
      reason: input.reason,
      endsAtMs: input.nowMs + input.minutes * 60_000,
      revokedAtMs: null,
    },
  }
}

/** An expired or revoked grant is refused on the next request, not the next session (rules 4 and 5). */
export function grantAllows(grant: Grant, actionName: string, nowMs: number): boolean {
  if (grant.revokedAtMs !== null) return false
  if (nowMs >= grant.endsAtMs) return false
  return grant.actionSet.includes(actionName)
}

/** The owner sees the grant with its reason and end time (rule 2). */
export function ownerGrantView(grant: Grant): {
  operatorId: string
  reason: string
  endsAtMs: number
} {
  return { operatorId: grant.operatorId, reason: grant.reason, endsAtMs: grant.endsAtMs }
}

/** An undo keeps the grant alive until the undo window closes (rule 7). */
export function grantSurvivesUndo(grant: Grant, undoWindowEndsAtMs: number): Grant {
  return undoWindowEndsAtMs > grant.endsAtMs ? { ...grant, endsAtMs: undoWindowEndsAtMs } : grant
}
