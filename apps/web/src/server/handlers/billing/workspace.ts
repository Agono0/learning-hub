/**
 * Which workspace the billing routes answer for.
 *
 * Billing belongs to a workspace someone holds a seat in, so the id comes from the caller's own
 * membership rather than from a page workspace the client remembered: a page workspace has no member
 * row, and asking about one would refuse a person who is entitled to their own bill. A caller who
 * names a workspace still has that id checked against their seat (IVL-003's "never read across
 * workspaces" applies to the bill as much as to the list).
 *
 * The seat is not enough. A key borrows its owner's seat, so the member row below answers with the
 * OWNER'S role and a `page:read` key read the workspace's bills that way; a session's seat can be a
 * custom role whose capability list is empty, which is what a plan-share invite grants (#2832). So
 * the capability is asked of every principal, session or key, next to the seat check. This used to
 * say "a session is untouched: its reach is the seat", which was written before an empty capability
 * set was something a seat could carry (#6115).
 */
import { memberRowForActor, memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import { ApiError } from '@/lib/api'
import { hasCapability } from '@learning-hub/core/auth/index'
import { requireKeyHolds, requireWorkspaceMember } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/principal'

export interface BillingWorkspace {
  workspaceId: string
  /** The caller's member row id: capability checks and audits name this, not the auth actor. */
  memberId: string
  role: 'owner' | 'admin' | 'member'
}

function roleOf(role: string): 'owner' | 'admin' | 'member' {
  return role === 'owner' ? 'owner' : role === 'admin' ? 'admin' : 'member'
}

/** What a caller must hold here: reading the bill, or moving money against it. */
export type BillingCapability = 'billing.view' | 'billing.manage'

export function resolveBillingWorkspace(
  principal: Principal,
  namedWorkspaceId: string | null,
  capability: BillingCapability = 'billing.view',
): BillingWorkspace {
  const seats = memberWorkspaces(principal.actorId)
  if (seats.length === 0)
    throw new ApiError(409, 'No workspace to bill', undefined, 'billing.no_workspace')
  const chosen = namedWorkspaceId
    ? seats.find((seat) => seat.workspaceId === namedWorkspaceId)
    : seats[0]
  if (!chosen) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  requireWorkspaceMember(principal, chosen.workspaceId)
  // The key's bound is marked for the end-of-request refusal, and the capability is then asked of
  // every principal: a member whose role carries nothing is refused here, not admitted on the seat.
  requireKeyHolds(principal, capability)
  if (!hasCapability(principal, capability))
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  const row = memberRowForActor(chosen.workspaceId, principal.actorId)
  if (!row) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  return { workspaceId: chosen.workspaceId, memberId: row.id, role: roleOf(row.role) }
}
