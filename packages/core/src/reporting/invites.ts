/**
 * The invite and onboarding view (spec 15.9, RPT-004). An admin sees which invites are pending,
 * expired, revoked or accepted, and which accepted people have not started, so a stalled rollout is
 * visible without asking anyone.
 *
 * Every state here is DERIVED from the invite's dates and the member record. Nothing in this module
 * stores a state, so a view cannot disagree with the record it reads. The create, resend and revoke
 * decisions already live in `../workspace/invite`; this module reads their results rather than
 * repeating their rules.
 */
import { maskAddress } from '../workspace/invite'

const DAY_MS = 86_400_000

/** A pending invite older than this is shown as stale, with a resend offered. */
export const INVITE_STALE_AFTER_DAYS = 3

/** The one onboarding step this view measures: the member's first successful sign-in. */
export const ONBOARDING_STEP = 'first successful sign-in' as const

export type InviteState = 'pending' | 'accepted' | 'expired' | 'revoked'

export interface InviteRecord {
  id: string
  address: string
  createdAtMs: number
  expiresAtMs: number
  acceptedAtMs: number | null
  revokedAtMs: number | null
}

/** The member an accepted invite produced, and when they first signed in, if they have. */
export interface InvitedMemberRecord {
  inviteId: string
  firstSignInAtMs: number | null
}

/**
 * The state of one invite, derived in this order: revoked, then accepted, then expired, then
 * pending. A revoked invite stays in the list with its date, so the history is not erased.
 */
export function inviteState(invite: InviteRecord, nowMs: number): InviteState {
  if (invite.revokedAtMs !== null) return 'revoked'
  if (invite.acceptedAtMs !== null) return 'accepted'
  if (Number.isFinite(invite.expiresAtMs) && nowMs >= invite.expiresAtMs) return 'expired'
  return 'pending'
}

export type OnboardingState = 'not-invited' | 'not-started' | 'started'

export interface InviteView {
  id: string
  /** The address as an admin may see it: masked, and nothing else about the person. */
  handle: string
  state: InviteState
  /** Pending and older than the stated age: offer a resend, do not silently renew. */
  stale: boolean
  ageDays: number
  /** An expired or revoked invite frees its seat immediately. */
  freesSeat: boolean
  onboarding: OnboardingState
}

/**
 * Build the list. "Not started" means the invite was accepted and the member has not signed in
 * since; "not invited" means there is no accepted member at all. Keeping them apart is the point of
 * the view: one is a person who has not arrived, the other is a person who was never asked.
 */
export function inviteViews(
  invites: readonly InviteRecord[],
  members: readonly InvitedMemberRecord[],
  nowMs: number,
): InviteView[] {
  const byInvite = new Map(members.map((member) => [member.inviteId, member]))
  return invites.map((invite) => {
    const state = inviteState(invite, nowMs)
    const ageDays = Math.max(0, Math.floor((nowMs - invite.createdAtMs) / DAY_MS))
    const member = byInvite.get(invite.id)
    const onboarding: OnboardingState =
      state !== 'accepted'
        ? 'not-invited'
        : member !== undefined && member.firstSignInAtMs !== null
          ? 'started'
          : 'not-started'
    return {
      id: invite.id,
      handle: maskAddress(invite.address),
      state,
      stale: state === 'pending' && ageDays > INVITE_STALE_AFTER_DAYS,
      ageDays,
      freesSeat: state === 'expired' || state === 'revoked',
      onboarding,
    }
  })
}

export type InviteCounts = Record<InviteState, number> & {
  total: number
  notStarted: number
  stale: number
}

/** Counts per state, plus the two numbers an admin acts on. Derived from the same list it shows. */
export function inviteCounts(views: readonly InviteView[]): InviteCounts {
  const counts: InviteCounts = {
    pending: 0,
    accepted: 0,
    expired: 0,
    revoked: 0,
    total: views.length,
    notStarted: 0,
    stale: 0,
  }
  for (const view of views) {
    counts[view.state] += 1
    if (view.onboarding === 'not-started') counts.notStarted += 1
    if (view.stale) counts.stale += 1
  }
  return counts
}

/**
 * One sentence for the top of the tab. It states the onboarding measure precisely, because a
 * number that does not say what it counts is a number nobody should act on.
 */
export function inviteSummary(views: readonly InviteView[]): string {
  const counts = inviteCounts(views)
  if (counts.total === 0) return 'No invites yet.'
  const parts = [
    `${counts.pending} pending`,
    `${counts.accepted} accepted`,
    `${counts.expired} expired`,
    `${counts.revoked} revoked`,
  ]
  const tail =
    counts.notStarted > 0
      ? ` ${counts.notStarted} accepted ${counts.notStarted === 1 ? 'person has' : 'people have'} not signed in yet; that is the ${ONBOARDING_STEP} this number counts.`
      : ''
  const stale =
    counts.stale > 0
      ? ` ${counts.stale} pending ${counts.stale === 1 ? 'invite is' : 'invites are'} stale and can be resent.`
      : ''
  return `${counts.total} ${counts.total === 1 ? 'invite' : 'invites'}: ${parts.join(', ')}.${tail}${stale}`
}
