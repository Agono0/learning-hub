import type { Migration } from './runner'

/**
 * 368, the corpus a profile version was published with (spec 24/20 ARE-210).
 * Two additive columns on `exam_profile_versions`: `questions` freezes the
 * question revisions of that publish, so an attempt started on version 1 keeps
 * grading against version 1 after the question is edited, and `changelog`
 * carries the author's line for the publish (empty is allowed). Both default,
 * so existing rows stay valid and nothing is rewritten.
 */
export const examProfileVersionCorpusMigration: Migration = {
  id: 368,
  name: 'exam-profile-version-corpus',
  up(ctx) {
    const cols = ctx.raw.prepare('PRAGMA table_info(exam_profile_versions)').all() as {
      name: string
    }[]
    const names = new Set(cols.map((c) => c.name))
    if (!names.has('questions')) {
      ctx.raw.exec(
        "ALTER TABLE exam_profile_versions ADD COLUMN questions TEXT NOT NULL DEFAULT '[]';",
      )
    }
    if (!names.has('changelog')) {
      ctx.raw.exec(
        "ALTER TABLE exam_profile_versions ADD COLUMN changelog TEXT NOT NULL DEFAULT '';",
      )
    }
  },
}
