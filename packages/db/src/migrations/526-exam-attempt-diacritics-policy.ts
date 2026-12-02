/**
 * 526, the diacritics policy a sitting was graded under (spec 24 ARE-041, ARE-053 review).
 *
 * `exam_attempts` stored the score and the answers but not the policy that produced the score, so the
 * answer review had to guess and regraded every typed answer under the default. One nullable text
 * column. Null means the sitting closed before this column existed (or was never submitted); the
 * review keeps using the default for those rows, which is what it did before. Additive, guarded,
 * idempotent.
 *
 * Number: highest on main 515, highest on any open PR head 525 (`525-planner-day-store.ts`), and
 * nobody had claimed 526 in #1456 when this was written.
 */
import type { Migration } from './runner'

export const examAttemptDiacriticsPolicyMigration: Migration = {
  id: 526,
  name: 'exam-attempt-diacritics-policy',
  up(ctx) {
    ctx.addColumn('exam_attempts', 'diacritics_policy', 'TEXT')
  },
}
