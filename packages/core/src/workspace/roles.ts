/**
 * Custom roles (ADX-002, spec 15.4).
 *
 * A custom role is a COPY of a built-in role with capabilities REMOVED,
 * never added beyond the admin's own set (rule 2). The capability model and
 * its validation live in `capabilities.ts`; this module is the decision
 * layer the roles screen and its API call:
 *
 * - creation validates the set against base AND creator (rule 2) and refuses
 *   a name collision with a built-in role;
 * - a capability the product removes is dropped from every stored custom
 *   role with an audit entry, and resolution falls back to the next narrower
 *   real set (rule 4, {@link planCapabilityRemoval});
 * - the screen's checklist is GENERATED from the capability catalog grouped
 *   by area (rule 3), so the screen can never drift from the table.
 */

import {
  BUILTIN_ROLES,
  CAPABILITIES,
  CAPABILITY_AREAS,
  isAllowlistOnly,
  resolveRoleCapabilities,
  validateCustomRole,
  type BuiltinRole,
  type CapabilityArea,
  type CapabilityId,
} from './capabilities'

export interface CustomRoleRow {
  id: string
  workspaceId: string
  name: string
  baseRole: BuiltinRole
  capabilities: readonly string[]
}

export type RoleCreateDecision =
  { ok: true; audit: { action: 'role.created' } } | { ok: false; reason: string }

/** Decide a custom role creation (rule 2 plus the name rules). */
export function decideCustomRoleCreate(input: {
  name: string
  baseRole: string
  capabilities: readonly string[]
  creatorCapabilities: readonly string[]
  existingNames: readonly string[]
}): RoleCreateDecision {
  const name = input.name.trim()
  if (name.length === 0) return { ok: false, reason: 'a custom role needs a name' }
  if ((BUILTIN_ROLES as readonly string[]).includes(name.toLowerCase())) {
    return {
      ok: false,
      reason: `"${name}" is a built-in role; a workspace cannot edit or shadow it`,
    }
  }
  if (input.existingNames.some((n) => n.toLowerCase() === name.toLowerCase())) {
    return { ok: false, reason: `a role named "${name}" already exists in this workspace` }
  }
  if (!input.capabilities || input.capabilities.length === 0) {
    return { ok: false, reason: 'a role with no capabilities is not a role; pick at least one' }
  }
  const invalid = validateCustomRole({
    baseRole: input.baseRole as BuiltinRole,
    capabilities: input.capabilities,
    creatorCapabilities: input.creatorCapabilities,
  })
  if (invalid) return { ok: false, reason: invalid }
  return { ok: true, audit: { action: 'role.created' } }
}

/**
 * The checklist the roles screen renders (rule 3), grouped by area, with
 * each capability's label in plain words. Generated from the catalog, so
 * adding a capability to the catalog adds it to the screen.
 */
export function roleChecklist(): {
  area: CapabilityArea
  items: { id: CapabilityId; label: string }[]
}[] {
  return CAPABILITY_AREAS.map((area) => ({
    area,
    // Two things keep a capability off this screen, and neither is a list of ids. An allowlist-only
    // capability is never a role's to grant (rule 11), so a checkbox for it could not be saved and
    // would be a lie on screen. And a capability with no label is one no person is asked to grant
    // (see `CapabilityDef.label`): the screen asks an admin to subtract powers by name, so a
    // capability with nothing to read is not something to offer. Everything else is listed, which
    // is what makes this generated from the catalog rather than maintained beside it.
    items: CAPABILITIES.flatMap((c) =>
      c.area === area && !isAllowlistOnly(c.id) && 'label' in c
        ? [{ id: c.id, label: c.label }]
        : [],
    ),
  })).filter((group) => group.items.length > 0)
}

/**
 * What a member with two grants sees (rule 6): their effective capabilities
 * in one place, so nobody guesses which grant applies.
 */
export function explainEffectiveCapabilities(
  grants: readonly { baseRole: BuiltinRole; capabilities?: readonly string[] }[],
): { id: CapabilityId; label: string; from: string[] }[] {
  const byId = new Map<CapabilityId, Set<string>>()
  grants.forEach((grant, i) => {
    const source = grant.baseRole + (grant.capabilities ? ` (custom grant ${i + 1})` : '')
    for (const id of resolveRoleCapabilities(grant)) {
      if (!byId.has(id)) byId.set(id, new Set())
      byId.get(id)!.add(source)
    }
  })
  // The same rule as the checklist: a member is shown what they hold in words, so a capability
  // with no label is not something to explain to them.
  return CAPABILITIES.flatMap((c) =>
    byId.has(c.id) && 'label' in c
      ? [{ id: c.id, label: c.label, from: [...byId.get(c.id)!] }]
      : [],
  )
}

/**
 * Plan the removal of a capability from the product (rule 4): every stored
 * custom role drops it, each drop is an audit entry, and a role left with
 * nothing beyond its base's narrower neighbour resolves to that neighbour.
 */
export function planCapabilityRemoval(input: {
  capability: CapabilityId
  roles: readonly CustomRoleRow[]
}): { roleId: string; dropped: CapabilityId; audit: { action: 'role.changed'; reason: string } }[] {
  return input.roles
    .filter((role) => role.capabilities.includes(input.capability))
    .map((role) => ({
      roleId: role.id,
      dropped: input.capability,
      audit: {
        action: 'role.changed' as const,
        reason: `capability "${input.capability}" was removed from the product and dropped from this role`,
      },
    }))
}
