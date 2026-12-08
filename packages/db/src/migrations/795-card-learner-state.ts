import type { Migration, MigrationContext } from './runner'

/**
 * 795, one schedule per seat (#6794).
 *
 * `cards` holds ten scheduling columns - `due`, `stability`, `difficulty`, `elapsed_days`,
 * `scheduled_days`, `reps`, `lapses`, `state`, `last_review`, `learning_step` - and they are one
 * value for the whole install. Two seats in one workspace therefore share one memory schedule: a
 * grade by either of them moves the queue for both, and 778's `revlog.actor_id` can say who graded
 * but not whose queue moved.
 *
 * This creates the row that makes the queue per seat. It is additive and carries no backfill: every
 * existing card keeps its columns and its present meaning, and a seat with no row here reads them.
 * The exception is a writer's decision, not this migration's - on an install with exactly one seat
 * that seat's first row is seeded from the card, because there the card's state is that person's own
 * history; on an install with more than one seat the row starts new, because a blend of everyone's
 * reviews is nobody's memory and copying it onto one person would invent an attribution.
 *
 * The key is `(card_id, learner_id)` and there is no workspace column: a card belongs to one deck in
 * one workspace, so the pair is already unambiguous, and a workspace column would let one card hold
 * two rows for one person. `card_learner_due_idx` is the queue read - one seat's rows, due first.
 *
 * Number 795: 794 (`task-items-wont-do-column`) is the highest landed, 791-794 are taken, and 778's
 * own entry in `docs/migrations/reserved.md` records that the per-learner row takes the next free
 * number above 777. Recorded there.
 *
 * `bury_until` was added to this file minutes after it landed, and that is safe for one reason: 795
 * has never been applied anywhere - not in CI, not locally, not on any database - so there is no
 * install whose table lacks the column, and a second migration adding one column to a table created
 * minutes earlier would only make a reader reconstruct what happened. Burying is per learner for the
 * same reason the memory state is: it records what one person saw in one sitting.
 *
 * The client runs `ensureSchemaTables` before this registry, so on a fresh database the table already
 * exists and the CREATE is a no-op. It is written anyway because a database opened by an older client
 * reaches this file with no table at all.
 */
const MIGRATION = 'card-learner-state'

export const cardLearnerStateMigration: Migration = {
  id: 795,
  name: MIGRATION,
  up(ctx: MigrationContext) {
    if (ctx.hasTable('card_learner_state')) return
    ctx.raw.exec(`CREATE TABLE "card_learner_state" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "card_id" INTEGER NOT NULL REFERENCES "cards"("id") ON DELETE CASCADE,
      "learner_id" TEXT NOT NULL,
      "due" TEXT NOT NULL,
      "stability" REAL NOT NULL DEFAULT 0,
      "difficulty" REAL NOT NULL DEFAULT 0,
      "elapsed_days" INTEGER NOT NULL DEFAULT 0,
      "scheduled_days" INTEGER NOT NULL DEFAULT 0,
      "reps" INTEGER NOT NULL DEFAULT 0,
      "lapses" INTEGER NOT NULL DEFAULT 0,
      "state" INTEGER NOT NULL DEFAULT 0,
      "last_review" TEXT,
      "learning_step" INTEGER NOT NULL DEFAULT 0,
      "bury_until" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "card_learner_state_uq" ON "card_learner_state" ("card_id", "learner_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "card_learner_due_idx" ON "card_learner_state" ("learner_id", "due");`,
    )
  },
}
