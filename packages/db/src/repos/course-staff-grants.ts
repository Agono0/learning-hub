/**
 * The staff seat on one course (#7580).
 *
 * `courses.staff` is a capability and capabilities are not course-scoped, so the course a person may
 * act on has to be a row. This is that row: a live grant names one course and one account, and the
 * role helpers ask it rather than the capability.
 */
import { and, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '@learning-hub/db/client'
import { courseStaffGrants } from '@learning-hub/db/schema/04-curriculum'

/** Whether this account holds a live staff grant on this course. */
export function isCourseStaffOn(
  courseId: number,
  actorId: string,
  db: LearningHubDB = getDb(),
): boolean {
  const row = db
    .select({ id: courseStaffGrants.id })
    .from(courseStaffGrants)
    .where(
      and(
        eq(courseStaffGrants.courseId, courseId),
        eq(courseStaffGrants.actorId, actorId),
        isNull(courseStaffGrants.revokedAt),
      ),
    )
    .get()
  return row !== undefined
}

/** Grant the staff seat on one course. Idempotent: a live grant is left alone. */
export function grantCourseStaff(
  input: { courseId: number; actorId: string; grantedBy: string; now?: number },
  db: LearningHubDB = getDb(),
): { granted: boolean } {
  if (isCourseStaffOn(input.courseId, input.actorId, db)) return { granted: false }
  db.insert(courseStaffGrants)
    .values({
      courseId: input.courseId,
      actorId: input.actorId,
      grantedBy: input.grantedBy,
      grantedAt: input.now ?? Date.now(),
    })
    .run()
  return { granted: true }
}

/** Revoke every live grant this account holds on this course. */
export function revokeCourseStaff(
  input: { courseId: number; actorId: string; revokedBy: string; now?: number },
  db: LearningHubDB = getDb(),
): { revoked: boolean } {
  const live = db
    .select({ id: courseStaffGrants.id })
    .from(courseStaffGrants)
    .where(
      and(
        eq(courseStaffGrants.courseId, input.courseId),
        eq(courseStaffGrants.actorId, input.actorId),
        isNull(courseStaffGrants.revokedAt),
      ),
    )
    .all()
  if (live.length === 0) return { revoked: false }
  const at = input.now ?? Date.now()
  for (const row of live) {
    db.update(courseStaffGrants)
      .set({ revokedAt: at, revokedBy: input.revokedBy })
      .where(eq(courseStaffGrants.id, row.id))
      .run()
  }
  return { revoked: true }
}

/** The accounts with a live grant on this course, for the staff screen. */
export function listCourseStaff(
  courseId: number,
  db: LearningHubDB = getDb(),
): { actorId: string; grantedBy: string; grantedAt: number }[] {
  return db
    .select({
      actorId: courseStaffGrants.actorId,
      grantedBy: courseStaffGrants.grantedBy,
      grantedAt: courseStaffGrants.grantedAt,
    })
    .from(courseStaffGrants)
    .where(and(eq(courseStaffGrants.courseId, courseId), isNull(courseStaffGrants.revokedAt)))
    .all()
}
