/**
 * The shapes and the small rules the members-page invitation panel needs (#3373), kept out of the
 * component so they can be tested without a DOM.
 *
 * The routes these talk to are `apps/web/src/server/handlers/workspaces/invites/**`; the body field
 * names here are the ones their `bodySchema` parses, and `workspace-invites-panel.test.ts` pins them.
 */

export interface InviteRow {
  id: string
  email: string
  role: string
  expiresAt: string
  lastSentAt: string | null
  resendCount: number
  extendedAt: string | null
}

/** `listWorkspaceInvites` answers `{ pending, expired }` (`packages/core/src/workspace/invite.ts`). */
export interface InviteList {
  pending: InviteRow[]
  expired: InviteRow[]
}

/** `createInvite` returns the token once and stores only its hash. */
export interface CreatedInvite {
  inviteId: string
  token: string
  expiresAt: string
}

/** The expiry the route accepts: `z.number().int().min(1).max(30)` (`invites/route.ts`). */
export const EXPIRY_DAYS_DEFAULT = 7
export const EXPIRY_DAYS_MAX = 30

/**
 * The body `POST /api/workspaces/invites` parses, built in one place so the field names are checked
 * against that schema rather than assembled inline at the call site. `actorId` is the caller's own
 * member id, which the handler checks with `assertMemberClaim`.
 */
export function inviteCreateBody(input: {
  workspaceId: string
  selfMemberId: string
  email: string
  role: string
  expiryDays?: number
}): Record<string, unknown> {
  return {
    workspaceId: input.workspaceId,
    actorId: input.selfMemberId,
    email: input.email.trim(),
    role: input.role,
    ...(input.expiryDays === undefined ? {} : { expiryDays: input.expiryDays }),
  }
}

/** The link the invitee opens. The token is a query parameter by design (`app/invite/detail`). */
export function acceptLink(token: string): string {
  return `/invite/detail?token=${encodeURIComponent(token)}`
}

/**
 * Whether another invitation can hold a seat. Pending invites hold seats (PRM-029), so the page's
 * own count is members plus pending invites against the plan's cap. `null` means the cap is unknown
 * here and the server stays the only judge.
 */
export function seatsFree(input: { used: number; pending: number; cap: number | null }): boolean | null {
  if (input.cap === null) return null
  return input.used + input.pending < input.cap
}

/** An expired invite is revoked and reissued, never extended (PRM-024 rule 4). */
export function canExtend(row: InviteRow, now: number): boolean {
  return Date.parse(row.expiresAt) > now
}
