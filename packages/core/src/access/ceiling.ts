/**
 * Grant ceiling (PRM-107). A principal can grant only roles at or below its own
 * role at the target scope, and only where it holds the sharing capability.
 * Pure: the caller passes the actor's effective role and capabilities.
 */
import type { BuiltinRole } from '../workspace/capabilities'
import { roleRank } from './effective-role'

export type CeilingDecision =
  | { ok: true }
  | {
      ok: false
      reason: 'grant_ceiling' | 'no_capability' | 'service_token' | 'owner_not_grantable'
    }

export interface CeilingInput {
  actorRole: BuiltinRole | null
  /** Capability ids the actor holds, for example `members.role` or `sharing.invite`. */
  actorCapabilities: readonly string[]
  actorIsServiceToken: boolean
  /** Role of the grant being created or edited. */
  targetRole: BuiltinRole
  /** Role of the grant before the edit, or null when creating one. */
  existingRole: BuiltinRole | null
}

export function checkGrantCeiling(input: CeilingInput): CeilingDecision {
  // PRM-107 rule 5: a service token can grant nothing in release 1.
  if (input.actorIsServiceToken) return { ok: false, reason: 'service_token' }
  if (input.actorRole === null) return { ok: false, reason: 'no_capability' }
  const can =
    input.actorCapabilities.includes('members.role') ||
    input.actorCapabilities.includes('sharing.invite')
  if (!can) return { ok: false, reason: 'no_capability' }
  // Rule 1: owner is never granted through a grant; ownership moves by transfer.
  if (input.targetRole === 'owner') return { ok: false, reason: 'owner_not_grantable' }
  const mine = roleRank(input.actorRole)
  if (roleRank(input.targetRole) > mine) return { ok: false, reason: 'grant_ceiling' }
  // Rule 4: a grant already above the actor's role is read-only to the actor.
  if (input.existingRole !== null && roleRank(input.existingRole) > mine) {
    return { ok: false, reason: 'grant_ceiling' }
  }
  return { ok: true }
}

/** The roles the share dialog may offer this actor (the line "You can grant up to editor"). */
export function grantableRoles(
  actorRole: BuiltinRole | null,
  roles: readonly BuiltinRole[],
): BuiltinRole[] {
  if (actorRole === null) return []
  return roles.filter((r) => r !== 'owner' && roleRank(r) <= roleRank(actorRole))
}
