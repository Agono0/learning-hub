/**
 * 521, shareable course links (spec 20 LMS-147).
 *
 * A token, the course it opens, who shared it, whether it is readable by anyone with the link or only by
 * someone who accepted an invite, and when it was withdrawn. Withdrawing sets the date; it does not
 * delete the row, because the learners who already enrolled keep their enrolment and their progress and
 * the record of the share is what says where they came from.
 *
 * Number 521 is the one after 518 to 520. Additive and idempotent.
 */
import type { Migration } from './runner'

export const courseShareLinksMigration: Migration = {
  id: 521,
  name: 'course-share-links',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "course_share_links" (
      "token" text PRIMARY KEY NOT NULL,
      "course_id" integer NOT NULL,
      "shared_by" text NOT NULL,
      "visibility" text NOT NULL,
      "created_at" text NOT NULL,
      "withdrawn_at" text
    )`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "course_share_links_course_idx" ON "course_share_links" ("course_id")`,
    )
  },
}
