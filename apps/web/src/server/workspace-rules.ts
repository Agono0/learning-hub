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

/** A suspended workspace accepts no new hosted work (SUS-001 rule 2); reads are never refused. */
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
