/**
 * Workspace deletion, two-step with a grace period (ADX-006, spec 15.4), and
 * the empty-workspace fast path (WCR-004, spec 15.12).
 *
 * The full path protects content: only an owner starts it (rule 1); step one
 * SCHEDULES the delete and makes the workspace read-only with a banner
 * naming the date (rule 2); any owner cancels in one action during the grace
 * period (rule 3); step two, at the scheduled time, needs a FRESH owner
 * confirmation — without it nothing is deleted and the banner says so
 * (rule 4). Billing stops at the scheduled date, not at the start (rule 6).
 * On completion hosted data goes and LOCAL copies on members' devices stay
 * (rule 8, PLN-001); the deletion record keeps id, date and actor, and no
 * content (rule 9).
 *
 * The empty path (WCR-004) exists because the grace period protects content
 * an empty workspace does not have: a workspace with no content beyond its
 * owner and settings deletes in ONE step with a typed name confirmation, and
 * its slug frees immediately (rule 5 there). "Empty" is defined by rule 1's
 * list, and a workspace that was EVER non-empty stays ineligible even when
 * everything was deleted (rule 3): tombstones and history count.
 */

/** Grace period between scheduling and the second confirmation (rule 2). */
export const WORKSPACE_DELETE_GRACE_DAYS = 30

export type DeleteScheduleDecision =
  | { ok: true; scheduledFor: string; audit: { action: 'workspace.delete.scheduled' } }
  | { ok: false; reason: string }

/** Decide step one. `actorIsOwner` carries rule 1; the typed name guards misclicks. */
export function decideWorkspaceDeleteSchedule(input: {
  actorIsOwner: boolean
  typedName: string
  workspaceName: string
  now: string
  alreadyScheduled: boolean
}): DeleteScheduleDecision {
  if (!input.actorIsOwner) {
    return { ok: false, reason: 'only an owner can delete the workspace' }
  }
  if (input.alreadyScheduled) {
    return {
      ok: false,
      reason: 'a delete is already scheduled; cancel it first or wait for confirmation time',
    }
  }
  if (input.typedName !== input.workspaceName) {
    return { ok: false, reason: 'type the workspace name exactly to schedule its deletion' }
  }
  const scheduledFor = new Date(
    Date.parse(input.now) + WORKSPACE_DELETE_GRACE_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString()
  return { ok: true, scheduledFor, audit: { action: 'workspace.delete.scheduled' } }
}

export type DeleteConfirmDecision =
  { ok: true; audit: { action: 'workspace.delete.completed' } } | { ok: false; reason: string }

/**
 * Decide step two (rule 4): due, still scheduled (not canceled), and a fresh
 * owner confirmation. When it refuses because the confirmation never came,
 * the reason is the banner text: the delete did NOT run.
 */
export function decideWorkspaceDeleteConfirm(input: {
  scheduledFor: string
  canceledAt: string | null
  now: string
  actorIsOwner: boolean
  freshConfirmation: boolean
}): DeleteConfirmDecision {
  if (input.canceledAt) {
    return { ok: false, reason: 'this delete was canceled; the workspace stays as it is' }
  }
  if (Date.parse(input.now) < Date.parse(input.scheduledFor)) {
    return {
      ok: false,
      reason: `the delete is scheduled for ${input.scheduledFor}; it has not run`,
    }
  }
  if (!input.actorIsOwner || !input.freshConfirmation) {
    return {
      ok: false,
      reason:
        'the delete did not run: it needs a fresh owner confirmation after the scheduled date',
    }
  }
  return { ok: true, audit: { action: 'workspace.delete.completed' } }
}

/** What the completion removes and what it keeps (rules 8 and 9). */
export const DELETE_COMPLETION_EFFECTS = {
  removesHostedData: true,
  keepsLocalCopies: true,
  recordKeeps: ['workspace_id', 'completed_at', 'actor'],
  recordDrops: 'all content',
} as const

/**
 * The emptiness definition (WCR-004 rule 1) and its check. Every counter is
 * fed by the repo from the content tables; `everHadContent` is the tombstone
 * and history signal (rule 3), so a workspace emptied BY deleting stays
 * ineligible.
 */
export interface WorkspaceEmptiness {
  pages: number
  cards: number
  formResponses: number
  membersBeyondOwner: number
  uploads: number
  exportArchives: number
  everHadContent: boolean
}

export function isWorkspaceEmpty(counts: WorkspaceEmptiness): boolean {
  return (
    counts.pages === 0 &&
    counts.cards === 0 &&
    counts.formResponses === 0 &&
    counts.membersBeyondOwner === 0 &&
    counts.uploads === 0 &&
    counts.exportArchives === 0 &&
    !counts.everHadContent
  )
}

export type EmptyDeleteDecision =
  | { ok: true; freesSlugImmediately: true; audit: { action: 'workspace.deleted' } }
  | { ok: false; reason: string }

/** Decide the one-step empty delete (WCR-004 rules 2 and 5). */
export function decideEmptyWorkspaceDelete(input: {
  actorIsOwner: boolean
  typedName: string
  workspaceName: string
  counts: WorkspaceEmptiness
}): EmptyDeleteDecision {
  if (!input.actorIsOwner) {
    return { ok: false, reason: 'only an owner can delete the workspace' }
  }
  if (!isWorkspaceEmpty(input.counts)) {
    return {
      ok: false,
      reason:
        'this workspace has content or history; use the scheduled delete with its grace period instead (danger zone)',
    }
  }
  if (input.typedName !== input.workspaceName) {
    return { ok: false, reason: 'type the workspace name exactly to delete it' }
  }
  return { ok: true, freesSlugImmediately: true, audit: { action: 'workspace.deleted' } }
}
