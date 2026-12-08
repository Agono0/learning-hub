/**
 * The workspace audit record (ADX-001 rule 10, ADX-005 rule 2, INV-003
 * rule 7, spec 15.4).
 *
 * The spec sent this slice to an existing audit table (PRM-040). None exists
 * for admin actions — `rif_audits` is a study-algorithm log and
 * `limit_changes` is the plans surface — so this slice adds a
 * workspace-scoped audit log of its own (`workspace_audit_log`), shaped so
 * the permissions bundle's global audit can absorb it later.
 *
 * Every admin action writes one entry with the ACTOR, the TARGET, the
 * ACTION, and the OLD and NEW values (ADX-001 rule 10). An entry is
 * append-only: corrections are new entries, never edits, so the log a
 * dispute reads is the log that was written.
 *
 * Rule for writers: the DECISION modules in this package return the audit
 * payload beside their verdict, and the repo writes it in the same
 * transaction as the change — an action and its audit row can never drift
 * apart.
 */

/** Actions this slice records. Stable strings, never reused (same rule as capability names). */
export const WORKSPACE_AUDIT_ACTIONS = [
  'workspace.created',
  'grant.created',
  'grant.removed',
  'link.created',
  'link.revoked',
  'workspace.slug.changed',
  'workspace.identity.changed',
  'workspace.settings.changed',
  'workspace.delete.scheduled',
  'workspace.delete.canceled',
  'workspace.delete.completed',
  'workspace.deleted',
  // A restore point put pages back. The entry carries which point and what came back with it.
  'workspace.restored',
  'member.role.changed',
  // MXP-001 rule 3: the date access lapses on changed. The entry carries the old and new day and
  // the cause ('end-date'), so the log can tell a date from a removal.
  'member.end_date.changed',
  'member.self_demoted',
  'member.removed',
  'member.deactivated',
  'member.reactivated',
  'member.joined',
  'member.content.transferred',
  'member.content.archived',
  'member.content.deleted',
  'workspace.owner.changed',
  'role.created',
  'role.changed',
  'invite.created',
  'invite.resent',
  'invite.extended',
  'denied',
  'invite.revoked',
  'invite.accepted',
  'domain.registered',
  'domain.verified',
  'domain.join_enabled',
  'domain.join_disabled',
  'audit.exported',
  'audit.chain_broken',
  'audit.retention_run',
  'audit.reads_enabled',
  'page.read',
  'denied',
  'denials.repeated',
  // PRM-100: a share read is sampled (one row per window, never one per request), so the
  // log can show a link was used without becoming a request log.
  'share_link.used',
  'plan_request.created',
  'plan_request.updated',
  'plan_request.approved',
  'plan_request.declined',
  'plan_request.expired',
  'plan_request.moot',
  'usage.members.read',
  'usage.members.exported',
  // Spec 11 PRM-101, PRM-102, PRM-106, PRM-107 and PRM-108 (lane L5e).
  'principal.email.changed',
  'principal.handle.changed',
  'principal.merged',
  'principal.suspended',
  'principal.restored',
  'workspace.access.changed',
  'workspace.limit.reached',
  'grant.refused',
  'member.self_demoted',
  // Forms and vault canvases: the two families whose rows already carry a workspace, so the row
  // they write can name the workspace the change happened in.
  'form.updated',
  'form.deleted',
  'form.link_rotated',
  'form.field.added',
  'form.field.updated',
  'form.field.deleted',
  'form.response.status_changed',
  'form.response.deleted',
  'canvas.created',
  'canvas.updated',
  'canvas.deleted',
  // A certificate is the learner's record, not a workspace's: the row is keyed to the learner.
  'certificate.revoked',
  // The pass mark and the completion rule decide who passed, and both belong to the course rather
  // than to a workspace: the row is keyed to the course, and carries both values.
  'course.pass_mark.changed',
  'course.completion_rule.changed',
  // An exam attempt is the learner's record: the row is keyed to the learner, not to a course.
  'exam_attempt.recorded',
  'exam_attempt.deleted',
  'exam_attempt.delete_undone',
  // The retake rules are course policy, like the completion rule: the row is keyed to the course.
  'course.retake_rules.changed',
] as const

export type WorkspaceAuditAction = (typeof WORKSPACE_AUDIT_ACTIONS)[number]

export interface WorkspaceAuditEntry {
  workspaceId: string
  /** Who did it: a member id, or 'system' for jobs (e.g. empty-workspace cleanup). */
  actor: string
  action: WorkspaceAuditAction
  /** What it happened to: a member id, invite id, setting key, or the workspace id. */
  target: string
  /** Value before, JSON-encoded; null when the action has no before. */
  oldValue: unknown
  /** Value after, JSON-encoded; null for deletions. */
  newValue: unknown
  at: string
}

/**
 * Build one entry. Kept trivial on purpose: the value of the audit log is in
 * WHO writes it (every admin path, in the same transaction), not in clever
 * formatting.
 */
export function auditEntry(
  input: Omit<WorkspaceAuditEntry, 'at'> & { at?: string },
): WorkspaceAuditEntry {
  return {
    workspaceId: input.workspaceId,
    actor: input.actor,
    action: input.action,
    target: input.target,
    oldValue: input.oldValue ?? null,
    newValue: input.newValue ?? null,
    at: input.at ?? new Date().toISOString(),
  }
}
