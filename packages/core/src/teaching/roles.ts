/**
 * Co-teachers and the audit trail (spec 20.04 LMS-056).
 *
 * A cohort can have more than one teacher. The owner keeps the settings and
 * the enrollment actions, a co-teacher grades and posts, and an assistant
 * grades drafts only. Every grade save, draft, release and enrollment change
 * writes an audit row with the actor, the item and the before and after, and
 * the owner can export the trail in the shape it is stored. Two teachers
 * grading the same submission see a conflict and the second save is refused
 * with the first grade shown. A removed co-teacher's past grades stay
 * attributed to them, and a co-teacher cannot remove the owner.
 *
 * Pure: the caller stores roles and the audit trail.
 */

export type Role = 'owner' | 'co-teacher' | 'assistant'

export type Power = 'settings' | 'enrollment' | 'grade' | 'release' | 'post' | 'draft-grade'

const POWERS: Record<Role, Power[]> = {
  owner: ['settings', 'enrollment', 'grade', 'release', 'post', 'draft-grade'],
  'co-teacher': ['grade', 'release', 'post', 'draft-grade'],
  assistant: ['draft-grade'],
}

export function can(role: Role, power: Power): boolean {
  return POWERS[role].includes(power)
}

export interface AuditRow {
  id: string
  cohortId: string
  actorId: string
  kind: 'grade.saved' | 'grade.drafted' | 'grade.released' | 'role.assigned' | 'enrollment.changed'
  targetId: string
  before: unknown
  after: unknown
  at: number
}

export type SaveResult =
  | { ok: true; grade: { submissionId: string; mark: number; by: string; at: number } }
  | { ok: false; refused: 'no-power' | 'conflict'; first?: { mark: number; by: string } }

/** A second save on a graded submission is refused and shows the first grade. */
export function saveGrade(input: {
  role: Role
  submissionId: string
  mark: number
  actor: string
  at: number
  existing?: { mark: number; by: string }
}): SaveResult {
  if (!can(input.role, 'grade')) return { ok: false, refused: 'no-power' }
  if (input.existing) return { ok: false, refused: 'conflict', first: input.existing }
  return {
    ok: true,
    grade: { submissionId: input.submissionId, mark: input.mark, by: input.actor, at: input.at },
  }
}

export interface RoleRow {
  userId: string
  role: Role
}

/** Only the owner removes people, and never the owner. */
export function mayRemove(input: { actorRole: Role; targetRole: Role }): boolean {
  if (input.targetRole === 'owner') return false
  return input.actorRole === 'owner'
}

/** Removal ends access. The audit trail is not rewritten, so past grades stay attributed. */
export function removeRole(
  roles: readonly RoleRow[],
  input: { actorRole: Role; target: RoleRow },
): { ok: true; roles: RoleRow[] } | { ok: false; refused: 'no-power' | 'cannot-remove-owner' } {
  if (!mayRemove({ actorRole: input.actorRole, targetRole: input.target.role })) {
    return {
      ok: false,
      refused: input.target.role === 'owner' ? 'cannot-remove-owner' : 'no-power',
    }
  }
  return { ok: true, roles: roles.filter((r) => r.userId !== input.target.userId) }
}

/** The trail is exportable by the owner in the shape it is stored. */
export function exportTrail(rows: readonly AuditRow[], actorRole: Role): AuditRow[] | null {
  return actorRole === 'owner' ? rows.map((row) => ({ ...row })) : null
}
