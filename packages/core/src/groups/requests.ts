/**
 * Join requests that need approval (spec SOC-1605). Pure state rules: one pending request per
 * person per group, who may decide, expiry after the stated period, and a decision that records
 * who and when. An approval joins with the role the invite grants and is not a second role choice.
 */
import type { InviteRole } from './invites'

/** Proposal in SOC-1605: an undecided request expires after 14 days. */
export const REQUEST_EXPIRY_MS = 14 * 86_400_000

export type RequestState = 'pending' | 'approved' | 'declined' | 'expired'

export interface JoinRequest {
  id: string
  groupId: string
  userId: string
  inviteId: string
  role: InviteRole
  state: RequestState
  requestedAt: number
  decidedAt: number | null
  decidedBy: string | null
  /** Shown to the person only when the approver chose to give one. */
  reason?: string | null
}

export type GroupRole = 'leader' | 'officer' | 'member'

export function canDecideRequests(role: GroupRole): boolean {
  return role === 'leader' || role === 'officer'
}

export type RequestError =
  | { code: 'already_pending'; requestId: string }
  | { code: 'not_allowed' }
  | { code: 'not_pending'; state: RequestState }

/** A person with a pending request cannot send a second one to the same group. */
export function canRequest(existing: JoinRequest[], groupId: string, userId: string, now: number) {
  const pending = existing.find(
    (r) => r.groupId === groupId && r.userId === userId && effectiveState(r, now) === 'pending',
  )
  return pending ? ({ code: 'already_pending', requestId: pending.id } as const) : null
}

/** A pending request past its period reads as expired without needing a job to flip it first. */
export function effectiveState(request: JoinRequest, now: number): RequestState {
  if (request.state === 'pending' && now - request.requestedAt >= REQUEST_EXPIRY_MS)
    return 'expired'
  return request.state
}

export function createRequest(
  input: { id: string; groupId: string; userId: string; inviteId: string; role: InviteRole },
  existing: JoinRequest[],
  now: number,
): { ok: true; request: JoinRequest } | { ok: false; error: RequestError } {
  const blocked = canRequest(existing, input.groupId, input.userId, now)
  if (blocked) return { ok: false, error: blocked }
  return {
    ok: true,
    request: { ...input, state: 'pending', requestedAt: now, decidedAt: null, decidedBy: null },
  }
}

/** The approver's view: display name, invite used and request time, and nothing else personal. */
export function approverView(
  request: JoinRequest,
  displayName: string,
): { requestId: string; displayName: string; inviteId: string; requestedAt: number } {
  return {
    requestId: request.id,
    displayName,
    inviteId: request.inviteId,
    requestedAt: request.requestedAt,
  }
}

/** Decides a request. Only the leader or an officer may, and only while it is pending. */
export function decideRequest(
  request: JoinRequest,
  decision: 'approved' | 'declined',
  by: { userId: string; role: GroupRole },
  now: number,
  reason?: string,
):
  | { ok: true; request: JoinRequest; joinRole: InviteRole | null }
  | { ok: false; error: RequestError } {
  if (!canDecideRequests(by.role)) return { ok: false, error: { code: 'not_allowed' } }
  const state = effectiveState(request, now)
  if (state !== 'pending') return { ok: false, error: { code: 'not_pending', state } }
  const next: JoinRequest = {
    ...request,
    state: decision,
    decidedAt: now,
    decidedBy: by.userId,
    reason: decision === 'declined' ? (reason ?? null) : null,
  }
  return { ok: true, request: next, joinRole: decision === 'approved' ? request.role : null }
}

/** What the person is told. A reason appears only if the approver gave one. */
export function requesterMessage(request: JoinRequest, now: number): string {
  switch (effectiveState(request, now)) {
    case 'pending':
      return 'Your request is waiting for the group leader or an officer to decide.'
    case 'approved':
      return 'Your request was approved.'
    case 'declined':
      return request.reason
        ? `Your request was declined. Reason given: ${request.reason}`
        : 'Your request was declined.'
    case 'expired':
      return 'Your request was not decided in time and has expired. You can ask again.'
  }
}
