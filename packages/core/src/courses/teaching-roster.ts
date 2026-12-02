/**
 * Who teaches a course (spec LMS-056 roles, LMS-205 a record that survives the teacher leaving).
 * Pure rules: no I/O, no clock.
 *
 * A teacher leaving deletes nothing. The roster row keeps the name and the day they left, so a mark
 * they gave still names them and a learner can see who decided. A course whose last teacher left is
 * unstaffed: it stays listed and readable, its learners keep their records, and new enrolments pause
 * until someone is added back through the ordinary co-teacher path. A course that never recorded a
 * teacher is not called unstaffed, because a legacy course is not an abandoned one.
 */

export const TEACHING_ROLES = ['owner', 'co_teacher', 'assistant'] as const
export type TeachingRole = (typeof TEACHING_ROLES)[number]

export function isTeachingRole(value: string): value is TeachingRole {
  return (TEACHING_ROLES as readonly string[]).includes(value)
}

/** The message key that names a role in words, never as an icon (LMS-205, Arabic and RTL). */
export function teachingRoleKey(role: TeachingRole): string {
  if (role === 'owner') return 'l9.teach.role.owner'
  if (role === 'assistant') return 'l9.teach.role.assistant'
  return 'l9.teach.role.coTeacher'
}

/** One roster row as stored. A removed row stays; it is the record of who taught and when. */
export interface TeachingRow {
  id: number
  teacherId: string
  teacherName: string
  role: TeachingRole
  addedAt: number
  addedBy: string
  removedAt: number | null
  removedBy: string | null
  removedReason: string | null
}

export interface TeachingMember {
  teacherId: string
  name: string
  role: TeachingRole
  /** When they joined the course. */
  since: number
}

export interface DepartedTeacher extends TeachingMember {
  /** When they left. Their marks stay theirs. */
  until: number
}

export interface TeachingLine {
  /**
   * True when the course has ever recorded a teacher. A course with no rows at all predates the
   * roster, so the line says nothing rather than calling it unstaffed.
   */
  recorded: boolean
  /** Teachers teaching it now, in the order they joined. */
  current: TeachingMember[]
  /** Teachers who left, newest first. Never listed as current. */
  departed: DepartedTeacher[]
  /** No teacher is left: the course page and the catalogue say so and enrolment pauses. */
  unstaffed: boolean
}

const bySince = (a: TeachingMember, b: TeachingMember) => a.since - b.since

/** The teaching line: who teaches it now, who left, and whether anybody is left at all. */
export function teachingLine(rows: readonly TeachingRow[]): TeachingLine {
  const sorted = [...rows].sort((a, b) => a.addedAt - b.addedAt || a.id - b.id)
  const current = new Map<string, TeachingMember>()
  const left = new Map<string, DepartedTeacher>()
  for (const row of sorted) {
    if (row.removedAt === null) {
      current.set(row.teacherId, {
        teacherId: row.teacherId,
        name: row.teacherName,
        role: row.role,
        since: row.addedAt,
      })
      // Someone added back is current again, and the earlier departure is history.
      left.delete(row.teacherId)
    } else if (!current.has(row.teacherId)) {
      left.set(row.teacherId, {
        teacherId: row.teacherId,
        name: row.teacherName,
        role: row.role,
        since: row.addedAt,
        until: row.removedAt,
      })
    }
  }
  return {
    recorded: rows.length > 0,
    current: [...current.values()].sort(bySince),
    departed: [...left.values()].sort((a, b) => b.until - a.until),
    unstaffed: rows.length > 0 && current.size === 0,
  }
}

/** New enrolments pause on an unstaffed course; an existing learner keeps their record (LMS-205). */
export function enrolmentPaused(line: TeachingLine): boolean {
  return line.unstaffed
}

export type RemovalRefusal = { ok: true } | { ok: false; code: 'cannot_remove_owner' }

/**
 * A co-teacher or an assistant cannot remove the owner or change the owner's role (LMS-056 rule 6).
 * The owner may leave their own course, and that is what makes it unstaffed.
 */
export function canRemoveTeacher(
  actorRole: TeachingRole,
  targetRole: TeachingRole,
): RemovalRefusal {
  if (targetRole === 'owner' && actorRole !== 'owner') {
    return { ok: false, code: 'cannot_remove_owner' }
  }
  return { ok: true }
}

/**
 * What removing one teacher does to the staffing, decided from the roster as it stands. Removing
 * keeps the row and records the day they left, so the roster still knows who taught the course.
 */
export function staffingAfterRemoval(
  rows: readonly TeachingRow[],
  teacherId: string,
  at: number,
): { unstaffed: boolean } {
  const after = rows.map((row) =>
    row.teacherId === teacherId && row.removedAt === null ? { ...row, removedAt: at } : row,
  )
  return { unstaffed: teachingLine(after).unstaffed }
}

/**
 * Who gave a mark (LMS-205 rules 3 and 7). The roster name is the first source, then the name the
 * mark carried when it was saved, then the account id: never a generic "staff" label, because a
 * learner may need to know who decided.
 */
export function markAttribution(
  rows: readonly TeachingRow[],
  teacherId: string,
  storedName?: string | null,
): { teacherId: string; name: string } {
  const row = [...rows].reverse().find((r) => r.teacherId === teacherId)
  const name = row?.teacherName?.trim() || storedName?.trim() || teacherId
  return { teacherId, name }
}

/** The sentence the course page shows about the teaching line, from the line itself. */
export function teachingStatement(line: TeachingLine): string {
  if (!line.recorded) return 'No teaching line has been recorded for this course.'
  if (line.unstaffed) {
    return 'No teacher is assigned to this course right now. New enrolments are paused and your own record stays.'
  }
  const names = line.current.map((m) => m.name).join(', ')
  return `Taught by ${names}.`
}
