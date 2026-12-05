/**
 * 469, a single question embedded alone (lane 7, spec 14.10 EMB-004).
 *
 * Two additive marks, both about the same surface:
 *
 * - `form_submissions.partial` says a response answered one question rather
 *   than the whole form. Analytics count those separately and the completion
 *   rate excludes them (rule 9), so the marker has to live on the row itself;
 *   deriving it later from a form that has since changed would be a guess.
 * - `form_embeds.single_question_full_link` is the owner's switch for the
 *   "open the full form" link a single-question embed shows after submission
 *   (rule 4). On by default, because a respondent who answered one question
 *   usually wants the rest.
 *
 * Additive and idempotent: an existing response reads as complete (0), which
 * is what it was, and an existing embed keeps offering the link (1).
 */
import type { Migration } from './runner'

export const embedSingleQuestionMigration: Migration = {
  id: 469,
  name: 'embed-single-question',
  up(ctx) {
    ctx.addColumn('form_submissions', 'partial', 'INTEGER NOT NULL DEFAULT 0')
    ctx.createIndex('form_submissions_partial_idx', 'form_submissions', ['form_id', 'partial'])
    ctx.addColumn('form_embeds', 'single_question_full_link', 'INTEGER NOT NULL DEFAULT 1')
  },
}
