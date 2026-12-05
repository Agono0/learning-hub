/**
 * Young members mode: the flag and who may switch it (COL-900).
 * A guard-rail set the owner can turn on. It collects no birth date.
 */

export interface WorkspaceYoungState {
  youngMode: boolean
  /** The adult supervisor named for the mode. Must be an owner. */
  supervisorId: string | null
}

/** Every field the mode collects from a member. Birth date is deliberately absent. */
export const YOUNG_MODE_MEMBER_FIELDS = ['displayName', 'avatarColor'] as const

export type YoungModeRefusal = 'owner_only' | 'supervisor_must_be_owner' | 'confirm_required'

export function canSwitchYoungMode(actorRole: string): boolean {
  return actorRole === 'owner'
}

/**
 * Turning the mode on needs an owner, a supervisor who is an owner, and the confirm step
 * that shows the changes. Turning it off is handled in leave.ts.
 */
export function turnOnYoungMode(input: {
  actorRole: string
  supervisorId: string
  supervisorRole: string
  confirmed: boolean
  current: WorkspaceYoungState
}): { ok: true; next: WorkspaceYoungState } | { ok: false; reason: YoungModeRefusal } {
  if (!canSwitchYoungMode(input.actorRole)) return { ok: false, reason: 'owner_only' }
  if (input.supervisorRole !== 'owner') return { ok: false, reason: 'supervisor_must_be_owner' }
  if (!input.confirmed) return { ok: false, reason: 'confirm_required' }
  return { ok: true, next: { youngMode: true, supervisorId: input.supervisorId } }
}

export function hasBirthDateField(fields: readonly string[]): boolean {
  return fields.some((f) => /birth|dob|age/i.test(f))
}
