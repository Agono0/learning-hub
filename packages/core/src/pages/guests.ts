/**
 * Guests and external people (spec PGS-324).
 *
 * A person outside the workspace is invited to one page with limits. A guest is
 * invited by email at can comment or can view, and at can edit only when the plan
 * allows it; a guest never gets full access. A guest sees the pages shared to
 * them and their children, never the workspace sidebar, the member list or other
 * guests. The dialog shows a Guest badge with the number of pages the guest can
 * reach. An invite expires after 7 days and a resend resets the expiry.
 * Converting a guest to a member needs an admin and keeps the page access as
 * direct rows. Removing a guest ends sessions on those pages within 60 seconds.
 */
import type { ShareLevel, ShareRow } from './share-levels'

export type GuestLevel = 'view' | 'comment' | 'edit'

export const GUEST_LEVELS: readonly GuestLevel[] = ['view', 'comment', 'edit']

/** An invite expires after 7 days. */
export const GUEST_INVITE_TTL_MS = 7 * 86_400_000

/** Removing a guest ends their sessions on those pages within a minute. */
export const GUEST_REMOVAL_MS = 60_000

export interface GuestInvite {
  id: string
  email: string
  level: GuestLevel
  invitedAt: number
  expiresAt: number
  /** Language the invite mail is written in, chosen by the owner. */
  language: 'en' | 'ar'
}

/** Can edit is offered only when the plan allows it; full access never is. */
export function guestLevels(input: { planAllowsEdit: boolean }): GuestLevel[] {
  return GUEST_LEVELS.filter((level) => (level === 'edit' ? input.planAllowsEdit : true))
}

export type InviteResult =
  | { ok: true; invite: GuestInvite }
  | { ok: false; key: 'guest.level-not-allowed' | 'guest.email-required' }

export function inviteGuest(input: {
  id: string
  email: string
  level: GuestLevel
  planAllowsEdit: boolean
  language: 'en' | 'ar'
  at: number
}): InviteResult {
  const email = input.email.trim()
  if (!email || !email.includes('@')) return { ok: false, key: 'guest.email-required' }
  if (!guestLevels({ planAllowsEdit: input.planAllowsEdit }).includes(input.level)) {
    return { ok: false, key: 'guest.level-not-allowed' }
  }
  return {
    ok: true,
    invite: {
      id: input.id,
      email,
      level: input.level,
      invitedAt: input.at,
      expiresAt: input.at + GUEST_INVITE_TTL_MS,
      language: input.language,
    },
  }
}

/** A resend keeps the invite and resets its expiry from the new send time. */
export function resendInvite(invite: GuestInvite, at: number): GuestInvite {
  return { ...invite, invitedAt: at, expiresAt: at + GUEST_INVITE_TTL_MS }
}

export function inviteExpired(invite: GuestInvite, nowMs: number): boolean {
  return nowMs > invite.expiresAt
}

export interface GuestBadge {
  key: 'guest.badge'
  params: { count: number }
}

/** The dialog shows the Guest badge with the number of pages the guest reaches. */
export function guestBadge(reachablePageCount: number): GuestBadge {
  return { key: 'guest.badge', params: { count: Math.max(0, Math.trunc(reachablePageCount)) } }
}

/** A guest sees the pages shared to them and their children, and nothing else. */
export function guestCanSee(input: {
  pageId: string
  sharedPageIds: readonly string[]
  childOfSharedPage: boolean
}): boolean {
  if (input.sharedPageIds.includes(input.pageId)) return true
  return input.childOfSharedPage
}

/** A guest never sees the member list, the workspace name list or other guests. */
export function guestSeesMemberList(): false {
  return false
}

/** Full access is never offered to a guest, whatever the plan says. */
export function guestLevelAllowed(level: ShareLevel | GuestLevel): boolean {
  return (GUEST_LEVELS as readonly string[]).includes(level)
}

/** Removing a guest ends their sessions on those pages by this time. */
export function removalDeadline(at: number): number {
  return at + GUEST_REMOVAL_MS
}

export interface ConvertResult {
  rows: ShareRow[]
  /** Rows that stay as direct grants after the person becomes a member. */
  keptDirect: number
}

/** Converting to a member keeps the page access as direct rows. */
export function convertGuestToMember(input: {
  rows: readonly ShareRow[]
  guestId: string
  level: ShareLevel
}): ConvertResult {
  const rows = input.rows.map((row) =>
    row.id === input.guestId
      ? { ...row, isGuest: false, level: input.level, source: { kind: 'direct' as const } }
      : row,
  )
  return { rows, keptDirect: rows.filter((row) => !row.isGuest && !row.isOwner).length }
}
