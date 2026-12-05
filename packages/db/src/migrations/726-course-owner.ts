import type { Migration } from './runner'

/**
 * 726 (provisional: the merger assigns the final number, as for every open head), who owns a course.
 *
 * `courses` named no owner, so the deletion pause "this person owns a course with learners and no
 * co-author" (REL-1908) could not be read. One nullable column, `owner_actor_id`, holds the verified
 * account that created the course.
 *
 * No backfill, on purpose. Nothing on an existing course says who made it with enough authority to
 * pause a deletion on their behalf: `retired_by` records who retired it, and authoring or adaptation
 * rows record who touched it. Guessing an owner would pause the wrong person's deletion, which is
 * worse than not pausing. Every course that exists today therefore has NULL, meaning unowned and
 * unresolved, not "nobody", and the pause does not fire for it until the owner is claimed.
 */
export const courseOwnerMigration: Migration = {
  id: 726,
  name: 'course-owner',
  up(ctx) {
    ctx.addColumn('courses', 'owner_actor_id', 'TEXT')
    ctx.raw.exec('CREATE INDEX IF NOT EXISTS courses_owner_idx ON courses (owner_actor_id)')
  },
}
