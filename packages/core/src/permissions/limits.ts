/**
 * Seat and role limits (PRM-106, spec 11).
 *
 * Every workspace has a member cap and a guest cap. The numbers are ours and
 * marked `proposal` in the spec: no vendor's number is adopted, so they live
 * in one table here and in the `workspaces` row, never in a handler.
 *
 * The rule that makes the cap honest: pending invites count. A burst of
 * invites cannot overshoot the cap by accepting later, because the seat is
 * taken when the invite is created. The owner never counts (rule 5), and a
 * removal frees a seat the moment it lands (rule 4).
 */

export interface SeatLimits {
  members: number
  guests: number
}

/**
 * PRM-106 rule 1. `proposal`: our own numbers, not a vendor's. The paid tier
 * keeps the same 1:1 member/guest shape so the two plans differ by size only.
 */
export const PROPOSED_LIMITS: Readonly<Record<'free' | 'paid', SeatLimits>> = {
  free: { members: 5, guests: 5 },
  paid: { members: 50, guests: 50 },
}

/** The caps a plan gets. An unknown plan id falls back to the free tier. */
export function limitsForPlan(planId: string): SeatLimits {
  return planId === 'paid' ? PROPOSED_LIMITS.paid : PROPOSED_LIMITS.free
}

export interface LimitUsage {
  /** Active members, not counting the owner (rule 5). */
  members: number
  /** Pending invites: they hold their seat (rule 2). */
  pendingInvites: number
  guests: number
  caps: SeatLimits
}

/** What the settings header shows, as `3 of 5` (rule 6). */
export function memberUsage(usage: LimitUsage): { used: number; cap: number } {
  return { used: usage.members + usage.pendingInvites, cap: usage.caps.members }
}

export type LimitDecision =
  { ok: true } | { ok: false; limit: 'members' | 'guests'; count: number; cap: number }

/**
 * PRM-106 rule 3: a request over the cap is refused with the limit's NAME and
 * the current count, so the dialog can say which cap it hit and by how much.
 */
export function checkMemberLimit(usage: LimitUsage): LimitDecision {
  const used = usage.members + usage.pendingInvites
  if (used >= usage.caps.members) {
    return { ok: false, limit: 'members', count: used, cap: usage.caps.members }
  }
  return { ok: true }
}

export function checkGuestLimit(usage: LimitUsage): LimitDecision {
  if (usage.guests >= usage.caps.guests) {
    return { ok: false, limit: 'guests', count: usage.guests, cap: usage.caps.guests }
  }
  return { ok: true }
}
