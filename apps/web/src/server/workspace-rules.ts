/**
 * Loads the stored facts and hands them to `readWorkspaceRules` (WS-1). One place, so the admin
 * route, the workspace settings read and the hosted-write guard cannot disagree about what a
 * suspended or deleting workspace may do. Nothing here decides permission: callers have already
 * passed requirePrincipal.
 */
import { listMembers, pendingWorkspaceDeletion } from '@learning-hub/db/repos/workspace-admin'
import * as workspaceRulesRepo from '@learning-hub/db/repos/workspace-rules'
import {
  readWorkspaceRules,
  type RuleMemberInput,
  type WorkspaceRules,
} from '@learning-hub/core/workspace/rules'
import { canWriteHosted } from '@learning-hub/core/workspace/suspension'
import { ApiError } from '@/lib/api'

/** The viewer's calendar day in the zone the screen sent; an unknown zone falls back to UTC. */
export function todayIn(tz: string, nowMs: number): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(nowMs))
  } catch {
    return new Date(nowMs).toISOString().slice(0, 10)
  }
}

export function loadWorkspaceRules(input: {
  workspaceId: string
  viewerMemberId: string
  tz: string
  nowMs?: number
}): WorkspaceRules {
  const nowMs = input.nowMs ?? Date.now()
  const stored = listMembers(input.workspaceId)
  const members: RuleMemberInput[] = stored.map((m) => ({
    id: m.id,
    displayName: m.displayName,
    email: m.email,
    role: m.role,
    state: m.state,
    joinedAtMs: m.joinedAt ? Date.parse(m.joinedAt) : null,
    lastActiveDay: m.lastActivityDate,
  }))
  const viewer = stored.find((m) => m.id === input.viewerMemberId)
  const pending = pendingWorkspaceDeletion(input.workspaceId)
  const forMs = pending ? Date.parse(pending.scheduledFor) : 0
  return readWorkspaceRules({
    nowMs,
    today: todayIn(input.tz, nowMs),
    viewer: {
      memberId: input.viewerMemberId,
      role: viewer?.role === 'owner' || viewer?.role === 'admin' ? viewer.role : 'self',
    },
    members,
    suspension: workspaceRulesRepo.readSuspension(input.workspaceId),
    hold: workspaceRulesRepo.readLegalHold(input.workspaceId),
    deletion: pending ? { scheduledForMs: forMs, restoreUntilMs: forMs } : null,
    publicSurfaces: workspaceRulesRepo.listPublicSurfaces(input.workspaceId),
    terms: workspaceRulesRepo.readCurrentTerms(input.workspaceId),
    acceptances: workspaceRulesRepo.listTermsAcceptances(input.workspaceId),
  })
}

/**
 * A suspended workspace accepts no new hosted work (SUS-001 rule 2); reads are never refused.
 *
 * The other half of that rule is what stays working while suspended: reading, searching, exporting,
 * downloading invoices and deleting your own content, and the owner can always lift the suspension
 * through `admin/workspace-rules`. So this guard is for writes that create or change the workspace's
 * people, settings or identity, not for everything that carries a body.
 *
 * TENANCY IDS ONLY. `workspace_suspensions` and `workspace_legal_holds` reference `workspaces.id`,
 * the tenant of record the admin surface, plans and invites key on. Page content lives in
 * `page_workspaces`, a separate table with no link to the tenant (`schema/26-...ts:22-25` defers
 * reconciling the two to the pages bundle), so a page-workspace id passed here finds no suspension
 * row and silently allows the write. Pass a tenancy id or do not call this.
 *
 * Wired: the invite and seat surface (`workspaces/invites/*`, `workspaces/domains/*`,
 * `admin/members/*`, `admin/ownership/transfer`) and the workspace's own settings, identity, roles,
 * flags, agreements and delete steps. Deliberately NOT wired, and each reason is the rule's:
 * - billing (plan changes, payment methods, invoices): a suspended workspace still owes money, and
 *   refusing payment is how a billing suspension becomes an unpayable workspace;
 * - operator actions and security (enforcement, appeals, session revocation, step-up): the parties
 *   who place or must review a suspension are the ones writing, and locking them out makes the
 *   state unmanageable;
 * - exports and backups (audit export, export bundles and their schedule, restore points): SUS-001
 *   rule 2 keeps exporting working while suspended, on purpose;
 * - retention and verification (audit retention, audit-chain verify): retention is a hold's rule
 *   (SUS-002 rule 2), not a suspension's, and verification writes nothing;
 * - preferences and warnings (saved audit filters, dismissed limit warnings): not hosted work;
 * - page workspaces (`workspaces/[id]/*`): a different id space, and today unlinkable - see above;
 * - plan requests and session end: billing-adjacent and security-adjacent, named rather than
 *   silently skipped;
 * - workspace creation: no existing workspace whose state could refuse it;
 * - cancelling a scheduled delete (`admin/workspace/delete/cancel`): a suspension refuses new work,
 *   and this is the way out of a destructive one. Refusing it would leave the workspace scheduled
 *   for deletion with no way to stop the clock, which is worse than the state the guard prevents,
 *   so it stays allowed and is named here rather than silently skipped;
 * - vault administration: undecided, not excluded - two routes that need their own decision.
 *
 * A legal hold is NOT asked here. SUS-002 freezes deletion and retention and leaves writing alone,
 * and folding the hold into this guard would turn a hold into the lockout SUS-002 rule 3 forbids.
 */
export function assertHostedWorkAllowed(workspaceId: string): void {
  if (!canWriteHosted(workspaceRulesRepo.readSuspension(workspaceId))) {
    throw new ApiError(
      423,
      'This workspace is suspended, so it accepts no new work. Reading and exporting still work.',
      undefined,
      'workspace_suspended',
    )
  }
}
