/**
 * 777, a staff seat that names the courses it covers (#7580).
 *
 * `courses.staff` is a capability: it says what a person may do, never which course. Every mutating
 * route in the curriculum family asked it, and `courseRoleOf` read it as a licence on every course,
 * so a member whose seat carried it could change any course's pass mark, assignments and marks.
 *
 * One table, no backfill. A staff holder with no row here holds nothing on any course, and the
 * install owner grants the first row on each course - the owner arm of `courseRoleForWrite` is what
 * keeps an unstaffed course staffable. Additive and idempotent.
 */
import type { Migration } from './runner'

export const courseStaffGrantsMigration: Migration = {
  id: 777,
  name: 'course-staff-grants',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_staff_grants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        actor_id TEXT NOT NULL,
        granted_by TEXT NOT NULL,
        granted_at INTEGER NOT NULL,
        revoked_at INTEGER,
        revoked_by TEXT
      );
      CREATE INDEX IF NOT EXISTS course_staff_grants_course_idx
        ON course_staff_grants (course_id, revoked_at);
      CREATE INDEX IF NOT EXISTS course_staff_grants_actor_idx
        ON course_staff_grants (actor_id);
    `)
  },
}
