import type { Migration } from './runner'

/**
 * 370, the passages a profile version was published with (spec 24/09 ARE-129
 * rule 4). One additive column on `exam_profile_versions`: `passages` freezes
 * the passages of that publish beside the questions that point at them, so a
 * passage edited after an exam started cannot change what that sitting read.
 * It defaults to an empty array, so existing versions stay valid and nothing is
 * rewritten.
 */
export const examProfileVersionPassagesMigration: Migration = {
  id: 370,
  name: 'exam-profile-version-passages',
  up(ctx) {
    const cols = ctx.raw.prepare('PRAGMA table_info(exam_profile_versions)').all() as {
      name: string
    }[]
    const names = new Set(cols.map((c) => c.name))
    if (!names.has('passages')) {
      ctx.raw.exec(
        "ALTER TABLE exam_profile_versions ADD COLUMN passages TEXT NOT NULL DEFAULT '[]';",
      )
    }
  },
}
