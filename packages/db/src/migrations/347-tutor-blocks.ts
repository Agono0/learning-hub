import type { Migration } from './runner'

/**
 * Slot 347 (lane A13, block 346 to 348). A tutor refusing one learner (SOC-1107 rules 5 and 6): one
 * row per tutor and learner, holding only who and when. It is never shown to the learner, who sees
 * the same refusal as any other decline, and it is reviewable if that learner reports the tutor.
 * Every step is idempotent.
 */
export const tutorBlocksMigration: Migration = {
  id: 347,
  name: 'tutor-blocks',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_blocks (tutor TEXT NOT NULL, learner TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (tutor, learner));
    `)
    ctx.createIndex('tutor_blocks_learner_idx', 'tutor_blocks', ['learner'])
  },
}
