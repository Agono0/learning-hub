/**
 * Which workspace the billing routes answer for.
 *
 * Billing belongs to a workspace someone holds a seat in, so the id comes from the caller's own
 * membership rather than from a page workspace the client remembered: a page workspace has no member
 * row, and asking about one would refuse a person who is entitled to their own bill. A caller who
 * names a workspace still has that id checked against their seat (IVL-003's "never read across
 * workspaces" applies to the bill as much as to the list).
 */
import { memberRowForActor, memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import { ApiError } from '@/lib/api'
import { requireWorkspaceMember } from '@/lib/auth'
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

export function resolveBillingWorkspace(
  principal: Principal,
  namedWorkspaceId: string | null,
): BillingWorkspace {
  const seats = memberWorkspaces(principal.actorId)
  if (seats.length === 0)
    throw new ApiError(409, 'No workspace to bill', undefined, 'billing.no_workspace')
  const chosen = namedWorkspaceId
    ? seats.find((seat) => seat.workspaceId === namedWorkspaceId)
    : seats[0]
  if (!chosen) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  requireWorkspaceMember(principal, chosen.workspaceId)
  const row = memberRowForActor(chosen.workspaceId, principal.actorId)
  if (!row) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  return { workspaceId: chosen.workspaceId, memberId: row.id, role: roleOf(row.role) }
}
