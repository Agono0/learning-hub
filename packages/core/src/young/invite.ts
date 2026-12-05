/**
 * Invitations in young members mode (COL-904). Owner-approved only, no public links, 7-day expiry.
 */

export const YOUNG_INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000

export interface YoungInvite {
  id: string
  workspaceId: string
  supervisorName: string
  createdAt: number
  expiresAt: number
  usedAt: number | null
}

/** Access requests are off in the mode. */
export function accessRequestsAllowed(youngMode: boolean): boolean {
  return !youngMode
}

/** Only an owner can invite; members cannot invite others. */
export function createYoungInvite(input: {
  actorRole: string
  approvedByOwner: boolean
  id: string
  workspaceId: string
  supervisorName: string
  now: number
}): { ok: true; invite: YoungInvite } | { ok: false; reason: 'owner_only' | 'approval_required' } {
  if (input.actorRole !== 'owner') return { ok: false, reason: 'owner_only' }
  if (!input.approvedByOwner) return { ok: false, reason: 'approval_required' }
  return {
    ok: true,
    invite: {
      id: input.id,
      workspaceId: input.workspaceId,
      supervisorName: input.supervisorName,
      createdAt: input.now,
      expiresAt: input.now + YOUNG_INVITE_TTL_MS,
      usedAt: null,
    },
  }
}

export function inviteUsable(invite: YoungInvite, now: number): boolean {
  return invite.usedAt === null && now < invite.expiresAt
}
