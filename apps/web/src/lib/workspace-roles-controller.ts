/**
 * State and pure helpers for the custom roles screen (ADX-002, spec 15.4).
 *
 * A custom role is a copy of a built-in role with capabilities removed (rule 2), so the screen
 * only ever lets the admin subtract: the checklist shows the base role's set, everything outside
 * it is unavailable rather than togglable. The checklist itself comes from the capability
 * catalog, so it cannot drift from the table (rule 3).
 */
import {
  BUILTIN_ROLES,
  BUILTIN_ROLE_CAPABILITIES,
  CAPABILITIES,
  isBuiltinRole,
  roleChecklist,
  type BuiltinRole,
  type CapabilityArea,
  type CapabilityId,
} from '@learning-hub/core/workspace'

export interface RoleDraft {
  name: string
  baseRole: BuiltinRole
  capabilities: string[]
}

export interface CustomRoleRow {
  id: string
  workspaceId: string
  name: string
  baseRole: string
  capabilities: string[]
  createdBy?: string | null
}

export const ROLE_CHOICES = BUILTIN_ROLES

// Only the labelled capabilities: an unlabelled one is one no person is asked to grant (see
// `CapabilityDef.label`), so `capabilityLabel` falls back to the id for it rather than inventing
// words nobody wrote.
const LABELS = new Map<string, string>(
  CAPABILITIES.flatMap((c) => ('label' in c ? [[c.id, c.label] as [string, string]] : [])),
)

export function capabilityLabel(id: string): string {
  return LABELS.get(id) ?? id
}

export function baseCapabilities(baseRole: BuiltinRole): string[] {
  return [...BUILTIN_ROLE_CAPABILITIES[baseRole]]
}

/** A new role starts as a copy of its base: the admin then removes what it should not have. */
export function initialDraft(baseRole: BuiltinRole = 'editor'): RoleDraft {
  return { name: '', baseRole, capabilities: baseCapabilities(baseRole) }
}

/** Switching the base keeps the overlap and drops what the new base cannot hold. */
export function withBaseRole(draft: RoleDraft, baseRole: BuiltinRole): RoleDraft {
  const allowed = new Set(baseCapabilities(baseRole))
  return {
    ...draft,
    baseRole,
    capabilities: draft.capabilities.filter((id) => allowed.has(id)),
  }
}

/** Toggle one capability. Anything outside the base role is ignored, never added (rule 2). */
export function toggleCapability(draft: RoleDraft, id: string): RoleDraft {
  if (!baseCapabilities(draft.baseRole).includes(id)) return draft
  return {
    ...draft,
    capabilities: draft.capabilities.includes(id)
      ? draft.capabilities.filter((c) => c !== id)
      : [...draft.capabilities, id],
  }
}

export interface ChecklistGroup {
  area: CapabilityArea
  items: { id: CapabilityId; label: string; granted: boolean; available: boolean }[]
}

/** The checklist the form renders: the whole catalog, with what the base role allows. */
export function checklistFor(baseRole: BuiltinRole): ChecklistGroup[] {
  const allowed = new Set(baseCapabilities(baseRole))
  return roleChecklist().map((group) => ({
    area: group.area,
    items: group.items.map((item) => ({
      id: item.id,
      label: item.label,
      granted: allowed.has(item.id),
      available: allowed.has(item.id),
    })),
  }))
}

/** Areas the base role can actually reach, so the form does not show rows it cannot use. */
export function availableGroups(baseRole: BuiltinRole): ChecklistGroup[] {
  return checklistFor(baseRole).filter((g) => g.items.some((i) => i.available))
}

/**
 * Why the draft cannot be saved yet, as a message key, or null when it can. The server repeats
 * these checks; this one exists so the form says what is wrong before the request.
 */
export function draftProblem(draft: RoleDraft, existingNames: readonly string[]): string | null {
  const name = draft.name.trim()
  if (name.length === 0) return 'roles.error.name'
  if (isBuiltinRole(name.toLowerCase())) return 'roles.error.builtin'
  if (existingNames.some((n) => n.toLowerCase() === name.toLowerCase()))
    return 'roles.error.duplicate'
  if (draft.capabilities.length === 0) return 'roles.error.none'
  return null
}

/** What a stored role takes away from its base, so the list can say it in words (rule 2). */
export function removedFromBase(role: Pick<CustomRoleRow, 'baseRole' | 'capabilities'>): {
  id: string
  label: string
}[] {
  const base = isBuiltinRole(role.baseRole) ? baseCapabilities(role.baseRole) : []
  return base
    .filter((id) => !role.capabilities.includes(id))
    .map((id) => ({ id, label: capabilityLabel(id) }))
}

/** The capabilities a stored role actually grants today: the stored set, narrowed by the base. */
export function effectiveCapabilities(
  role: Pick<CustomRoleRow, 'baseRole' | 'capabilities'>,
): string[] {
  if (!isBuiltinRole(role.baseRole)) return []
  const base = new Set(baseCapabilities(role.baseRole))
  return role.capabilities.filter((id) => base.has(id))
}

export function countCapabilities(role: Pick<CustomRoleRow, 'baseRole' | 'capabilities'>): {
  granted: number
  base: number
} {
  const base = isBuiltinRole(role.baseRole) ? baseCapabilities(role.baseRole).length : 0
  return { granted: effectiveCapabilities(role).length, base }
}

/** Built-in roles as cards: the same shape whether or not a custom role exists. */
export function builtinSummary(baseRole: BuiltinRole): {
  role: BuiltinRole
  count: number
  labels: string[]
} {
  const caps = baseCapabilities(baseRole)
  return { role: baseRole, count: caps.length, labels: caps.map(capabilityLabel) }
}
