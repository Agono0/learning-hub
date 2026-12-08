/**
 * Workspace invite reads and guards (L5d, spec 11 PRM-022, 024, 025, 029).
 *
 * Creation, resend, revoke and acceptance live in workspace-admin.ts with the
 * rest of the member flows; this module carries what those flows share and
 * what the list and link screens read: the rate counters, the seat guard,
 * the pending list, the extension, and the four-state link view.
 */

import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import {
  INVITE_TOKEN_PREFIX,
  decideInviteRateLimit,
  resolveInviteViewState,
  workspaceInviteDailyLimit,
  type InviteViewState,
} from '@learning-hub/core/workspace'
import { sha256Hex } from '@learning-hub/core/crypto-sync'
import { getDb, type LearningHubDB } from '../client'
import { inviteRateCounters, workspaceInvites, workspaceMembers, workspaces } from '../schema'
import { NoSeatError, RateLimitedError } from './invite-errors'
import { ValidationError } from '../review-errors'

export { NoSeatError, RateLimitedError }

const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

/** The window an instant falls in: the hour for a principal, the UTC day for a workspace. */
function windowStart(now: string, spanMs: number): string {
  return new Date(Math.floor(Date.parse(now) / spanMs) * spanMs).toISOString()
}

/** Count one attempt (PRM-025 rule 2) and return the running count for its window. */
export function bumpInviteRateCounter(
  input: { scope: 'principal_hour' | 'workspace_day'; scopeId: string; now: string },
  opts: { db?: LearningHubDB } = {},
): number {
  const db = opts.db ?? getDb()
  const span = input.scope === 'principal_hour' ? HOUR_MS : DAY_MS
  const start = windowStart(input.now, span)
  db.insert(inviteRateCounters)
    .values({ scope: input.scope, scopeId: input.scopeId, windowStart: start, count: 1 })
    .onConflictDoUpdate({
      target: [
        inviteRateCounters.scope,
        inviteRateCounters.scopeId,
        inviteRateCounters.windowStart,
      ],
      set: { count: sql`${inviteRateCounters.count} + 1` },
    })
    .run()
  const row = db
    .select({ count: inviteRateCounters.count })
    .from(inviteRateCounters)
    .where(
      and(
        eq(inviteRateCounters.scope, input.scope),
        eq(inviteRateCounters.scopeId, input.scopeId),
        eq(inviteRateCounters.windowStart, start),
      ),
    )
    .get()
  return row?.count ?? 1
}

/**
 * Count the attempt, then evaluate the limits (PRM-025). The caller writes
 * the hourly denial audit (rule 6) and throws {@link RateLimitedError}.
 */
export function evaluateInviteRateLimit(
  input: { workspaceId: string; actorId: string; workspaceDailyLimitSetting?: number | null },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const principalCount = bumpInviteRateCounter(
    { scope: 'principal_hour', scopeId: input.actorId, now },
    { db },
  )
  const workspaceCount = bumpInviteRateCounter(
    { scope: 'workspace_day', scopeId: input.workspaceId, now },
    { db },
  )
  return decideInviteRateLimit({
    principalCountThisHour: principalCount,
    workspaceCountToday: workspaceCount,
    workspaceDailyLimit: workspaceInviteDailyLimit(input.workspaceDailyLimitSetting),
    secondsUntilHourReset:
      (Date.parse(windowStart(now, HOUR_MS)) + HOUR_MS - Date.parse(now)) / 1000,
    secondsUntilDayReset: (Date.parse(windowStart(now, DAY_MS)) + DAY_MS - Date.parse(now)) / 1000,
  })
}

/** The current hour window, for the once-per-hour denial audit (PRM-025 rule 6). */
export function inviteHourWindow(now: string): string {
  return windowStart(now, HOUR_MS)
}

/**
 * The seat guard for invites (PRM-029 rules 1, 3 and 5): accepted members
 * and live pending invites together must fit the limit, so a burst of
 * invites cannot overfill a workspace, and the check runs again at
 * acceptance because a seat may have been taken in between.
 */
export function assertInviteSeat(
  input: { workspaceId: string; seatLimit: number | null | undefined; excludingInviteId?: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): void {
  if (input.seatLimit == null) return
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const members = db
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, input.workspaceId),
        eq(workspaceMembers.state, 'active'),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .all().length
  const pending = db
    .select({ id: workspaceInvites.id })
    .from(workspaceInvites)
    .where(
      and(
        eq(workspaceInvites.workspaceId, input.workspaceId),
        isNull(workspaceInvites.acceptedAt),
        isNull(workspaceInvites.revokedAt),
        gt(workspaceInvites.expiresAt, now),
      ),
    )
    .all()
    .filter((i) => i.id !== input.excludingInviteId).length
  if (members + pending >= input.seatLimit) throw new NoSeatError()
}

export interface InviteLinkView {
  state: InviteViewState
  workspaceName: string
  role: string
  inviterName: string
  /** Masked, so the wrong-account screen never reads the address aloud. */
  email: string
  expiresAt: string
}

/**
 * The tenancy workspace an invite token names, or null when no row matches.
 *
 * Acceptance is the invite write that adds a person and takes a seat, and the four routes that
 * manage an invite refuse a suspended workspace before they write (SUS-001 rule 2). On the accept
 * path the token is the only thing that names the workspace, so the suspension check reads it here
 * before the accept transaction rather than taking a workspace id from the body.
 */
export function inviteWorkspaceIdForToken(
  input: { token: string },
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const invite = db
    .select({ workspaceId: workspaceInvites.workspaceId })
    .from(workspaceInvites)
    .where(eq(workspaceInvites.tokenHash, sha256Hex(input.token)))
    .get()
  return invite?.workspaceId ?? null
}

/**
 * What an opened invite link resolves to (PRM-021): one of four states with
 * the inviter, the workspace and the role, and never any page content.
 */
export function getInviteLinkView(
  input: { token: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): InviteLinkView | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  if (!input.token.startsWith(INVITE_TOKEN_PREFIX)) return null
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
  return {
    state: resolveInviteViewState(invite, now),
    workspaceName: ws?.name ?? 'this workspace',
    role: invite.role,
    inviterName: inviter?.displayName ?? 'the inviter',
    email: invite.email,
    expiresAt: invite.expiresAt,
  }
}
