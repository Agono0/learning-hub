/**
 * Session ratings (spec SOC-403 rules 5 and 6). Additive columns on `tutor_sessions`: each side's
 * score, its optional comment and when it was written, so a rating can be corrected inside seven
 * days and never after. Nothing here stores a price, a rank or an attributed score.
 *
 * Number assigned at merge as main max+1; file name, object id and array position set then.
 */
import type { Migration } from './runner'

const COLUMNS: Array<[string, string]> = [
  ['tutor_rating', 'integer'],
  ['tutor_rating_comment', 'text'],
  ['tutor_rated_at', 'integer'],
  ['learner_rating', 'integer'],
  ['learner_rating_comment', 'text'],
  ['learner_rated_at', 'integer'],
]

export const tutorSessionRatingsMigration: Migration = {
  id: 457,
  name: 'tutor-session-ratings',
  up(ctx) {
    const exists = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'tutor_sessions'`)
      .get() as { name?: string } | undefined
    if (!exists) return
    const cols = ctx.raw.prepare(`PRAGMA table_info("tutor_sessions")`).all() as Array<{
      name: string
    }>
    for (const [name, type] of COLUMNS) {
      if (!cols.some((column) => column.name === name)) {
        ctx.raw.exec(`ALTER TABLE "tutor_sessions" ADD COLUMN "${name}" ${type}`)
      }
    }
  },
}
