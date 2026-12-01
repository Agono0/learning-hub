/**
 * A session timeout policy (STO-001 to STO-003, spec 15.49).
 *
 * The workspace rule that sessions must not live forever: the setting, the moment it bites,
 * and the record it leaves.
 *
 * The rules this module holds:
 *
 * - The maximum session age comes from a stated set, is off by default and is per
 *   workspace, and turning it on or tightening it states how many sessions it will end
 *   before it ends them (STO-001 rules 1 and 2).
 * - Age counts from sign-in, not from last activity, and the setting says so (rule 3);
 *   loosening never resurrects an ended session (rule 4); owners are covered (rule 5).
 * - A timed-out session ends at its next ordinary request with a message naming the policy,
 *   the sign-in history records it as its own kind, and the member returns to where they
 *   were with drafts intact, never mid-confirmation (STO-002).
 * - Every change is audited with the affected count, there are no per-member exceptions,
 *   and the current value is visible to every member (STO-003).
 */

/** STO-001 rule 1: a stated set, off by default. */
export const TIMEOUT_OPTIONS_HOURS = [0, 8, 24, 168] as const

export interface SessionPolicy {
  maxAgeHours: number
  updatedBy: string
  updatedAt: string
}

export interface PolicySession {
  id: string
  memberId: string
  signedInAt: string
  endedAt: string | null
}

export type PolicyChange =
  | {
      ok: true
      preChangeCount: number
      endsIds: string[]
      audit: {
        actor: string
        oldHours: number
        newHours: number
        affectedCount: number
        at: string
      }
      line: string
    }
  | { ok: false; reason: string }

/** STO-001 rules 1, 2 and 5: the announced count before the change, owners included. */
export function setSessionPolicy(input: {
  actorRole: string
  actorId: string
  current: SessionPolicy
  nextHours: number
  sessions: readonly PolicySession[]
  now: string
}): PolicyChange {
  if (input.actorRole !== 'owner') {
    return { ok: false, reason: 'Only an owner can change the session timeout.' }
  }
  if (!TIMEOUT_OPTIONS_HOURS.includes(input.nextHours as 0 | 8 | 24 | 168)) {
    return {
      ok: false,
      reason: `The maximum session age is one of ${TIMEOUT_OPTIONS_HOURS.join(', ')} hours, where 0 means off.`,
    }
  }
  const now = Date.parse(input.now)
  const exceeding =
    input.nextHours === 0
      ? []
      : input.sessions.filter(
          (session) =>
            session.endedAt === null &&
            now - Date.parse(session.signedInAt) > input.nextHours * 3_600_000,
        )
  const line =
    input.nextHours === 0
      ? 'Sessions are no longer ended by age. Sessions already ended stay ended.'
      : `${exceeding.length} current session${exceeding.length === 1 ? '' : 's'} are older than ${input.nextHours} hours and will be ended. Every member is covered, owners included.`
  return {
    ok: true,
    preChangeCount: exceeding.length,
    endsIds: exceeding.map((session) => session.id),
    audit: {
      actor: input.actorId,
      oldHours: input.current.maxAgeHours,
      newHours: input.nextHours,
      affectedCount: exceeding.length,
      at: input.now,
    },
    line,
  }
}

/** STO-001 rule 4: loosening applies to future sessions and brings nothing back. */
export function loosenPolicy(input: { endsIds: readonly string[] }): {
  appliesTo: 'future sessions'
  resurrected: string[]
  line: string
} {
  return {
    appliesTo: 'future sessions',
    resurrected: [],
    line: `The looser setting applies from now on. The ${input.endsIds.length} session${input.endsIds.length === 1 ? '' : 's'} already ended stay ended; a session cannot come back.`,
  }
}

/** STO-002 rules 1 and 2: the message names the policy, and the history has its own kind. */
export function timeoutEnding(input: { workspaceName: string; maxAgeHours: number }): {
  message: string
  historyKind: 'policy_timeout'
} {
  return {
    message: `${input.workspaceName} requires signing in again every ${input.maxAgeHours} hours. Sign in to continue where you were.`,
    historyKind: 'policy_timeout',
  }
}

/** STO-002 rules 3 and 4: the member lands where they were, drafts survive, confirmations finish first. */
export function returnAfterTimeout(input: { page: string; draftsHeld: readonly string[] }): {
  page: string
  draftsSurvive: true
  drafts: readonly string[]
  midConfirmRule: string
} {
  return {
    page: input.page,
    draftsSurvive: true,
    drafts: input.draftsHeld,
    midConfirmRule:
      'A session in the middle of a payment or an irreversible confirmation is not interrupted. The ending takes effect at the next ordinary request after it.',
  }
}

/** STO-002 rule 5: policies are per workspace and a member in two lives under each. */
export function perWorkspaceLine(input: { workspaceNames: readonly string[] }): { line: string } {
  return {
    line: `Session age is set per workspace. Your sessions in ${input.workspaceNames.join(' and ')} each follow that workspace's own rule.`,
  }
}

/** STO-003 rules 1, 2 and 3: audited with the count, no exceptions, visible to members. */
export function policyStatement(policy: SessionPolicy): {
  auditLine: string
  exceptions: { exists: false; why: string }
  memberLine: string
} {
  const value =
    policy.maxAgeHours === 0
      ? 'Sessions are not ended by age in this workspace.'
      : `Sessions in this workspace end ${policy.maxAgeHours} hours after sign-in.`
  return {
    auditLine: `Last changed by ${policy.updatedBy} on ${policy.updatedAt}. Every change records the actor, the old and new durations and the sessions it ends.`,
    exceptions: {
      exists: false,
      why: 'There are no per-member exceptions. An exception list for a session policy would be a backdoor with a settings page, and service access never rides a member session.',
    },
    memberLine: value,
  }
}
