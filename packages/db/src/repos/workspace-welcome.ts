/**
 * The first screen a new member sees in someone else's workspace (spec 09.12, COL-150 and COL-151).
 *
 * The facts come from the invite (the token is the credential the person already holds), the member
 * row the acceptance created, and the account's own tip state. The rules that decide what to show are
 * in `@learning-hub/core/workspace-onboarding`; this file only reads and stamps the two timestamps
 * those rules name.
 *
 * What is deliberately absent: the workspace's pages. `workspace_pages` hangs off `page_workspaces`
 * and the admin `workspaces` table has no link to it, so a member's readable page list cannot be
 * answered from the invite's workspace id. The screen shows the member list instead and says so,
 * rather than showing a page list from a different workspace.
 */
import { and, eq } from 'drizzle-orm'
import { sha256Hex } from '@learning-hub/core/crypto-sync'
import { WELCOME_TIP_ID } from '@learning-hub/core/workspace-onboarding'
import { getDb, type LearningHubDB } from '../client'
import { workspaceInvites, workspaceMembers, workspaces } from '../schema'
import { isTipSilenced } from './onboarding-tips'

export interface WorkspaceWelcomeView {
  workspaceId: string
  workspaceName: string
  inviterName: string
  /** The role the invite granted, as the invite row says. */
  role: string
  /** The member row the acceptance created, or null when the invite was never accepted. */
  member: {
    id: string
    displayName: string
    role: string
    state: string
    onboardedAt: string | null
  } | null
  /** Active members with their roles, so the first screen says who is here (COL-151 rule 1). */
  members: { displayName: string; role: string }[]
  /** Whether this account already hid the welcome checklist (rule 3, rule 10). */
  checklistDismissed: boolean
  /**
   * Whether AI and attachments are on in this workspace. Null means the tree does not say, and the
   * screen leaves the statement out rather than claiming "off".
   */
  aiEnabled: boolean | null
  attachmentsShared: boolean | null
}

/**
 * Read the welcome facts for an invite token. Returns null when the token is not an invite this
 * install issued, so a wrong or rotated link cannot be told from another.
 */
export function getWorkspaceWelcome(
  input: { token: string; ownerId: string },
  opts: { db?: LearningHubDB } = {},
): WorkspaceWelcomeView | null {
  const db = opts.db ?? getDb()
  const invite = db
    .select()
    .from(workspaceInvites)
    .where(eq(workspaceInvites.tokenHash, sha256Hex(input.token)))
    .get()
  if (!invite) return null
  const ws = db.select().from(workspaces).where(eq(workspaces.id, invite.workspaceId)).get()
  const inviter = db
    .select({ displayName: workspaceMembers.displayName })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, invite.workspaceId),
        eq(workspaceMembers.id, invite.invitedBy),
      ),
    )
    .get()
  const memberRow = db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, invite.workspaceId),
        eq(workspaceMembers.email, invite.email),
      ),
    )
    .get()
  const members = db
    .select({ displayName: workspaceMembers.displayName, role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, invite.workspaceId),
        eq(workspaceMembers.state, 'active'),
      ),
    )
    .all()
  return {
    workspaceId: invite.workspaceId,
    workspaceName: ws?.name ?? 'this workspace',
    inviterName: inviter?.displayName ?? 'the inviter',
    role: invite.role,
    member: memberRow
      ? {
          id: memberRow.id,
          displayName: memberRow.displayName,
          role: memberRow.role,
          state: memberRow.state,
          onboardedAt: memberRow.onboardedAt ?? null,
        }
      : null,
    members: members.slice(0, 50),
    checklistDismissed: isTipSilenced(input.ownerId, WELCOME_TIP_ID, opts),
    // The tree has no AI or attachment switch for an admin workspace, so both are unknown.
    aiEnabled: null,
    attachmentsShared: null,
  }
}

/**
 * Stamp the member's first entry, once. A second entry keeps the first time: the column answers "when
 * did this member first see this workspace", not "when did they last open it" (COL-151 rule 9).
 */
export function markWorkspaceEntered(
  input: { memberId: string; nowIso: string },
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(workspaceMembers)
    .where(eq(workspaceMembers.id, input.memberId))
    .get()
  if (!row || row.onboardedAt !== null) return false
  db.update(workspaceMembers)
    .set({ onboardedAt: input.nowIso })
    .where(eq(workspaceMembers.id, input.memberId))
    .run()
  return true
}
