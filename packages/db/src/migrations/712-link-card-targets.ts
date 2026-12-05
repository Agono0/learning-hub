import type { Migration } from './runner'

/**
 * Card references in the link index (KNW-320, spec 05.13). Number 712, after 711.
 *
 * A card embed block indexes one row with `target_kind` 'card' and the card's own id, so the card
 * can say which pages reference it and a removed card leaves a row that reads as removed instead of
 * vanishing. `target_kind` is TEXT and already holds page, block, heading and alias, so nothing is
 * rewritten and no row is touched: what a card's reference list needs is a read by kind and id, and
 * that is what this index serves.
 *
 * Additive and idempotent: a fresh database gets the index from schema.ts, an existing one here.
 */
export const linkCardTargetsMigration: Migration = {
  id: 712,
  name: 'link-card-targets',
  up(ctx) {
    ctx.createIndex('link_index_rows_card_idx', 'link_index_rows', [
      'workspace_id',
      'target_kind',
      'target_id',
    ])
  },
}
