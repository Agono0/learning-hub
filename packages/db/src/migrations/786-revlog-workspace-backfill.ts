import type { Migration } from './runner'

/**
 * A review row takes the workspace of the card it graded (#7771). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * `revlog.workspace_id` arrived with the content family's expand (migration 766's family, #2421) and
 * the review service has written it ever since: `packages/db/src/review-service.ts` resolves
 * `decks.workspace_id` for the card's deck and puts it on the row it inserts. What that leaves is
 * every row written before the column existed, which is NULL. NULL is not a neutral value here - the
 * readers treat it as the install's own content, so on a multi-seat install a member's reviews from
 * before the expand count toward the owner's retention and not toward the member's, and the owner's
 * own number is the sum of everybody's. That is why `GET /api/review/stats` could not be scoped when
 * its two neighbours were: scoping a half-filled column would have made every number quietly smaller.
 *
 * The attribution is recoverable rather than guessed, and by the same rule the writer uses. The row
 * names its card, the card names its workspace, and the card names its deck, which names a workspace
 * too. So a row takes the card's workspace where the card has one, and the card's deck's workspace
 * where it does not - exactly the `COALESCE(cards.workspace_id, decks.workspace_id)` the write path
 * resolves at insert time. A row whose card is gone, or whose card and deck both carry no workspace,
 * keeps NULL: nothing on it says whose it is, and NULL already means the install's own rows, which is
 * what those are on the single-device install that wrote them.
 *
 * Not knowable from the repository: how many rows this touches on a given install. The count is the
 * rows where `workspace_id IS NULL` and the card-and-deck lookup finds a workspace; the migration is
 * written so that it is correct at zero as well, which is the case on a fresh database where the
 * schema already carries the column and there is nothing to backfill.
 *
 * Data only, no DDL, and idempotent: the `WHERE workspace_id IS NULL` is what makes a second run a
 * no-op.
 */
const MIGRATION = 'revlog-workspace-backfill'

export const revlogWorkspaceBackfillMigration: Migration = {
  id: 786,
  name: MIGRATION,
  up(ctx) {
    ctx.raw.exec(`
      UPDATE "revlog"
         SET "workspace_id" = (
           SELECT COALESCE("cards"."workspace_id", "decks"."workspace_id")
             FROM "cards"
             LEFT JOIN "decks" ON "decks"."id" = "cards"."deck_id"
            WHERE "cards"."id" = "revlog"."card_id"
         )
       WHERE "workspace_id" IS NULL
         AND EXISTS (
           SELECT 1
             FROM "cards"
             LEFT JOIN "decks" ON "decks"."id" = "cards"."deck_id"
            WHERE "cards"."id" = "revlog"."card_id"
              AND COALESCE("cards"."workspace_id", "decks"."workspace_id") IS NOT NULL
         );
    `)
  },
}
