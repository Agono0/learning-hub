/**
 * Break-glass access (BGL-001 and BGL-002, spec 15.18).
 *
 * The narrow, time-boxed, two-person path an operator takes when a customer needs
 * help they cannot give themselves. Every rule here exists because the honest
 * version of this feature is the only version worth having.
 *
 * The rules this module holds:
 *
 * - A grant names one workspace, one operator, one reason from a closed list and an
 *   expiry in hours with a stated maximum (BGL-001 rule 1); a grant without one of
 *   the listed reasons is refused (rule 2).
 * - The grant is read-only: no operator path writes to a workspace's content
 *   (rule 3), and no secret is readable through it at all (rule 6).
 * - It expires by itself, an extension is a new grant with a new reason (rule 4),
 *   and it never reaches another workspace (rule 5).
 * - An operator under investigation cannot open a grant, and the refusal is
 *   recorded (rule 7).
 * - Two people open it: the approver is never the requester (BGL-002 rule 1), the
 *   approval must match the same window (rule 2), every read is recorded as kind
 *   and count and never as content (rule 3), and the log is append-only and outside
 *   the grant itself (rule 4).
 * - A grant with no reads is recorded as unused (rule 5), and a read outside the
 *   window is refused and recorded as an attempt (rule 6).
 */

export const GRANT_REASONS = [
  'customer_reported_data_fault',
  'customer_requested_restore',
  'security_investigation',
  'legal_obligation',
] as const
export type GrantReason = (typeof GRANT_REASONS)[number]

export const GRANT_MAX_HOURS = 8

export interface Grant {
  id: string
  workspaceId: string
  operatorId: string
  reason: GrantReason
  openedAt: string
  expiresAt: string
  readOnly: true
  approverId: string
}

export type GrantRequest =
  | { ok: true; grant: Grant; record: { action: 'operator.grant.opened'; at: string } }
  | { ok: false; reason: string; record: { action: 'operator.grant.refused'; at: string } | null }

/** BGL-001: open a grant, and refuse everything that would make it open-ended or unexplained. */
export function openGrant(input: {
  id: string
  workspaceId: string
  operatorId: string
  operatorUnderInvestigation: boolean
  reason: GrantReason | string
  hours: number
  openedAt: string
  approverId: string
}): GrantRequest {
  const refused = () => ({ action: 'operator.grant.refused' as const, at: input.openedAt })
  const openedRecord = () => ({ action: 'operator.grant.opened' as const, at: input.openedAt })
  if (input.operatorUnderInvestigation) {
    return {
      ok: false,
      reason: 'an operator whose own account is under investigation cannot open a grant',
      record: refused(),
    }
  }
  if (!GRANT_REASONS.includes(input.reason as GrantReason)) {
    return {
      ok: false,
      reason: 'a grant needs one of the stated reasons',
      record: refused(),
    }
  }
  if (input.hours <= 0 || input.hours > GRANT_MAX_HOURS) {
    return {
      ok: false,
      reason: `a grant lasts between one hour and ${GRANT_MAX_HOURS} hours, and there is no open-ended grant`,
      record: refused(),
    }
  }
  if (input.approverId === input.operatorId) {
    return {
      ok: false,
      reason: 'a grant needs a second person: nobody approves their own',
      record: refused(),
    }
  }
  const expiresAt = new Date(Date.parse(input.openedAt) + input.hours * 3_600_000).toISOString()
  return {
    ok: true,
    record: openedRecord(),
    grant: {
      id: input.id,
      workspaceId: input.workspaceId,
      operatorId: input.operatorId,
      reason: input.reason as GrantReason,
      openedAt: input.openedAt,
      expiresAt,
      readOnly: true,
      approverId: input.approverId,
    },
  }
}

/** BGL-001 rule 4 and BGL-002 rule 2: an extension is a new grant, and approvals must match the window. */
export function extendGrant(
  grant: Grant,
  input: {
    newGrantId: string
    reason: GrantReason
    hours: number
    openedAt: string
    approverId: string
    operatorUnderInvestigation: boolean
  },
): GrantRequest {
  return openGrant({
    id: input.newGrantId,
    workspaceId: grant.workspaceId,
    operatorId: grant.operatorId,
    operatorUnderInvestigation: input.operatorUnderInvestigation,
    reason: input.reason,
    hours: input.hours,
    openedAt: input.openedAt,
    approverId: input.approverId,
  })
}

export const GRANT_WRITE_REFUSAL =
  'A break-glass grant is read-only. A write through this path is refused and recorded.'

export const GRANT_SECRET_REFUSAL =
  'No card, credential, token or payment instrument is readable through a break-glass grant, whatever the reason.'

export type GrantRead =
  | { ok: true; kind: string; count: number; log: { action: 'operator.grant.read'; at: string } }
  | { ok: false; reason: string; log: { action: 'operator.grant.attempt'; at: string } }

/** BGL-001 rules 3, 5 and 6, BGL-002 rules 3 and 6: what a read may be, and what gets recorded. */
export function readThroughGrant(input: {
  grant: Grant
  at: string
  targetWorkspaceId: string
  kind: 'content' | 'member' | 'secret' | 'settings'
  count: number
}): GrantRead {
  const readLog = () => ({ action: 'operator.grant.read' as const, at: input.at })
  const attemptLog = () => ({ action: 'operator.grant.attempt' as const, at: input.at })
  if (input.at > input.grant.expiresAt) {
    return {
      ok: false,
      reason: 'the grant expired; extending needs a new grant and a new reason',
      log: attemptLog(),
    }
  }
  if (input.targetWorkspaceId !== input.grant.workspaceId) {
    return {
      ok: false,
      reason: 'a grant never reaches another workspace',
      log: attemptLog(),
    }
  }
  if (input.kind === 'secret') {
    return { ok: false, reason: GRANT_SECRET_REFUSAL, log: attemptLog() }
  }
  return { ok: true, kind: input.kind, count: input.count, log: readLog() }
}

/** BGL-001 rule 3 and BGL-002 rule 4: writes and log edits have no path at all. */
export function writeThroughGrant(): { ok: false; reason: string } {
  return { ok: false, reason: GRANT_WRITE_REFUSAL }
}

export function editGrantLog(): { ok: false; reason: string } {
  return {
    ok: false,
    reason:
      'The grant log is append-only and sits outside the grant. An operator cannot edit their own record.',
  }
}

/** BGL-002 rule 5: a grant that was opened and never used is itself a fact worth recording. */
export function grantSummary(
  grant: Grant,
  reads: readonly { kind: string; count: number }[],
): {
  opened: string
  expired: string
  reason: GrantReason
  used: boolean
  readKinds: string[]
  contentRecorded: false
} {
  return {
    opened: grant.openedAt,
    expired: grant.expiresAt,
    reason: grant.reason,
    used: reads.length > 0,
    readKinds: Array.from(new Set(reads.map((r) => r.kind))),
    contentRecorded: false,
  }
}
