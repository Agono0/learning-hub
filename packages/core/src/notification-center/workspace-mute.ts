/**
 * Muting one workspace's notifications without leaving it (PWM-001, spec 15.108).
 *
 * The member's own volume knob, per workspace, sitting in front of the
 * notification center's categories. The rules this module holds:
 *
 * - The mute is per member, per workspace, and invisible to the owner and other
 *   members (rule 1): a mute the owner can see is a social signal the member
 *   never agreed to send.
 * - The security kinds never mute (rule 2): a role change, an access
 *   revocation, a new device sign-in and the member's own lapse warning arrive
 *   on any channel they would normally use.
 * - The mute is an outer gate over NTF-001's categories (rule 3): a muted
 *   workspace sends nothing routine whatever the member's category settings
 *   say, and unmuting restores exactly those settings because the mute never
 *   wrote to them.
 * - The mute is instant and quiet (rule 4): no audit entry, no notice.
 * - For a workspace the member owns, the ownership-critical kinds stay out of
 *   the mute's reach (rule 5): an owner muting plan and billing warnings is a
 *   footgun with an invoice attached.
 */

/** Routine kinds - what a mute silences. */
export const ROUTINE_WORKSPACE_KINDS = [
  'response_digest',
  'announcement',
  'lapse_reminder',
  'member_joined',
  'activity_digest',
] as const

/** Kinds that never mute, whatever the member's switch says (rule 2). */
export const SECURITY_WORKSPACE_KINDS = [
  'access_revoked',
  'role_changed',
  'new_device_signin',
  'own_lapse_warning',
] as const

/** Kinds an owner cannot mute at all (rule 5). */
export const OWNER_CRITICAL_KINDS = ['billing', 'plan_warning'] as const

export const WORKSPACE_NOTIFICATION_KINDS = [
  ...ROUTINE_WORKSPACE_KINDS,
  ...SECURITY_WORKSPACE_KINDS,
  ...OWNER_CRITICAL_KINDS,
] as const

export type RoutineWorkspaceKind = (typeof ROUTINE_WORKSPACE_KINDS)[number]
export type SecurityWorkspaceKind = (typeof SECURITY_WORKSPACE_KINDS)[number]
export type OwnerCriticalKind = (typeof OWNER_CRITICAL_KINDS)[number]
export type WorkspaceNotificationKind = (typeof WORKSPACE_NOTIFICATION_KINDS)[number]

export function isSecurityKind(kind: WorkspaceNotificationKind): kind is SecurityWorkspaceKind {
  return (SECURITY_WORKSPACE_KINDS as readonly string[]).includes(kind)
}

export function isOwnerCriticalKind(kind: WorkspaceNotificationKind): kind is OwnerCriticalKind {
  return (OWNER_CRITICAL_KINDS as readonly string[]).includes(kind)
}

export type MuteDecision =
  | {
      deliver: true
      /** Why the mute did not apply, when it was on. */
      passedBy?: 'security' | 'owner-critical'
    }
  | { deliver: false; reason: 'workspace-muted' | 'category-off' }

/**
 * The outer gate. Order: security pass-through, owner-critical pass-through,
 * the mute, then NTF-001's own category setting. The category check stays the
 * caller's job (`evaluateDelivery`); this module only decides whether the
 * workspace's mute is allowed to swallow the notification at all.
 */
export function shouldDeliverWorkspaceNotification(input: {
  kind: WorkspaceNotificationKind
  /** The member's mute row for this workspace. */
  muted: boolean
  /** Is this member the workspace's owner? */
  isOwner: boolean
  /** NTF-001's answer for the category, already computed. */
  categoryEnabled: boolean
}): MuteDecision {
  if (isSecurityKind(input.kind)) {
    return input.categoryEnabled
      ? { deliver: true, passedBy: 'security' }
      : { deliver: false, reason: 'category-off' }
  }
  if (input.isOwner && isOwnerCriticalKind(input.kind)) {
    return { deliver: true, passedBy: 'owner-critical' }
  }
  if (input.muted) return { deliver: false, reason: 'workspace-muted' }
  return input.categoryEnabled ? { deliver: true } : { deliver: false, reason: 'category-off' }
}

/**
 * Kinds this member's mute actually reaches, for the switch's own note. The
 * ownership-critical kinds are not in the routine list at all, so the switch
 * reaches the same kinds for an owner and for a member (rule 5).
 */
export function mutableKinds(): readonly WorkspaceNotificationKind[] {
  return ROUTINE_WORKSPACE_KINDS
}

export type MuteToggleDecision =
  | {
      ok: true
      /** Rule 4: a personal volume knob is not a governance act. */
      audit: false
      notifiesAnyone: false
      /** The stored row, for the caller's write. */
      row: { workspaceId: string; userId: string; muted: boolean }
      /** Rule 3: unmuting restores the member's category settings untouched. */
      leavesCategoryPrefsAlone: true
    }
  | { ok: false; reason: string }

/** Mute or unmute. Self only, instant, silent (rules 1 and 4). */
export function decideWorkspaceMute(input: {
  actorId: string
  subjectUserId: string
  workspaceId: string
  muted: boolean
}): MuteToggleDecision {
  if (input.actorId !== input.subjectUserId) {
    return { ok: false, reason: 'a mute is personal; only you can change yours' }
  }
  if (input.workspaceId.trim() === '') {
    return { ok: false, reason: 'a mute is per workspace' }
  }
  return {
    ok: true,
    audit: false,
    notifiesAnyone: false,
    row: { workspaceId: input.workspaceId, userId: input.subjectUserId, muted: input.muted },
    leavesCategoryPrefsAlone: true,
  }
}

/** The one line under the switch, in the member's words. */
export function muteSwitchNote(input: { isOwner: boolean }): string {
  const base = 'Silences routine updates from this workspace. You keep full access.'
  return input.isOwner
    ? `${base} Billing and plan warnings always arrive.`
    : `${base} Access changes and security notices always arrive.`
}
