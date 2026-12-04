/**
 * Onboarding into a shared workspace (spec 09.12, COL-150 and COL-151).
 *
 * The rules for the first two minutes in someone else's workspace, as data a screen can render: what
 * a role may do, said in words before the member discovers it by a refused action, what the workspace
 * sees about them, and when the three-item checklist is allowed to appear.
 *
 * Pure by construction: the caller reads the member row, the dismissal and the workspace's own
 * switches and passes them in. Nothing here reads a clock, storage or the network.
 */

/** What a role can actually do, in the three shapes a first screen has to word differently. */
export type WelcomeRoleKind = 'edit' | 'comment' | 'guest'

/**
 * The role names this app ships (`workspace_roles` rows are custom ids, so an unknown name is
 * treated as `comment`: the conservative reading, because a screen that over-promises editing is
 * worse than one that under-promises it and lets the server allow more).
 */
const EDIT_ROLES = new Set(['owner', 'admin', 'editor', 'member', 'teacher', 'assistant'])
const COMMENT_ROLES = new Set(['commenter', 'viewer', 'reader', 'guest-commenter'])

/** The kind of a role name, from the built-in names and the `guest` prefix. */
export function roleKind(role: string): WelcomeRoleKind {
  const name = role.trim().toLowerCase()
  if (name.startsWith('guest')) return 'guest'
  if (EDIT_ROLES.has(name)) return 'edit'
  if (COMMENT_ROLES.has(name)) return 'comment'
  return 'comment'
}

/** The one sentence a member reads about their own role (COL-151 rule 4, rule 5). */
export function roleLineKey(role: string): string {
  const kind = roleKind(role)
  if (kind === 'guest') return 'workspaceWelcome.role.guest'
  if (kind === 'comment') return 'workspaceWelcome.role.canComment'
  return 'workspaceWelcome.role.canEdit'
}

/** The three checklist items, in the order COL-151 rule 2 names them. */
export const WELCOME_CHECKLIST: readonly { id: string; key: string }[] = [
  { id: 'open', key: 'workspaceWelcome.checklist.open' },
  { id: 'comment', key: 'workspaceWelcome.checklist.comment' },
  { id: 'invite-nobody', key: 'workspaceWelcome.checklist.inviteNobody' },
]

/** The tip id the welcome checklist's dismissal is stored under, per account (rule 10). */
export const WELCOME_TIP_ID = 'workspace-welcome'

export interface FirstEntryFacts {
  /** The role the membership holds, as the member row says. */
  role: string
  /** When this member first entered this workspace, or null when they never have. */
  onboardedAt: string | null
  /** The account-level dismissal of the checklist (rule 3: never reappears after it). */
  checklistDismissed: boolean
  /** Whether the member turned presence on (rule 7); null when the workspace does not say. */
  presenceEnabled?: boolean | null
  /** Whether AI is enabled in this workspace (COL-150 rule 3); null when it is not known. */
  aiEnabled?: boolean | null
  /** Whether attachments are shared with members (COL-150 rule 3); null when it is not known. */
  attachmentsShared?: boolean | null
}

export interface FirstEntryPlan {
  roleKind: WelcomeRoleKind
  roleLine: string
  /** Whether the three-item checklist is shown at all. */
  showChecklist: boolean
  /** Why it is hidden, or null while it is shown. */
  checklistHidden: 'dismissed' | 'onboarded' | null
  /** A guest sees no workspace navigation (rule 5). */
  showWorkspaceNav: boolean
  /** The member list is part of the first screen, except for a guest, who sees only the shared scope. */
  showMemberList: boolean
  /**
   * The statements the screen carries, as message keys. A statement is only included when the fact
   * behind it is known: an unknown AI switch is left out rather than stated as off.
   */
  statements: string[]
}

/**
 * The first-entry plan for these facts.
 *
 * The checklist shows once per account and never again after a dismissal (rules 2, 3 and 10), and it
 * is not replayed on a second device because `onboardedAt` is per member per workspace (rule 9). A
 * member who is already onboarded in this workspace still gets the role line and the visibility
 * statements: those are reference, not onboarding, and a read-only member should never learn their
 * role from a refused action.
 */
export function firstEntryPlan(facts: FirstEntryFacts): FirstEntryPlan {
  const kind = roleKind(facts.role)
  const statements = ['workspaceWelcome.sees']
  if (facts.aiEnabled === true) statements.push('workspaceWelcome.aiOn')
  if (facts.aiEnabled === false) statements.push('workspaceWelcome.aiOff')
  if (facts.attachmentsShared === true) statements.push('workspaceWelcome.attachments')
  // Nothing is created on the member's behalf (rule 8), and the screen says so in the same words
  // whether or not the checklist is showing.
  statements.push('workspaceWelcome.nothingCreated')

  const hidden: FirstEntryPlan['checklistHidden'] = facts.checklistDismissed
    ? 'dismissed'
    : facts.onboardedAt !== null
      ? 'onboarded'
      : null

  return {
    roleKind: kind,
    roleLine: roleLineKey(facts.role),
    showChecklist: hidden === null,
    checklistHidden: hidden,
    showWorkspaceNav: kind !== 'guest',
    showMemberList: kind !== 'guest',
    statements,
  }
}

/**
 * Whether presence is shown for this member (rule 7). An unknown switch is treated as off: showing
 * someone as online because the read failed is the one mistake the member cannot undo.
 */
export function presenceShown(presenceEnabled: boolean | null | undefined): boolean {
  return presenceEnabled === true
}
