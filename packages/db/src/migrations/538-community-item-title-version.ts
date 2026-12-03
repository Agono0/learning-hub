import type { Migration } from './runner'

/**
 * 538, a community item's title and version (spec SOC-701; the marketplace governance screen needs
 * both fields to show a listing and to say what a copy is a copy of).
 *
 *   community_items.title    what the person publishing called it, as they wrote it, or null.
 *   community_items.version  the item's own version at the moment it was shared, or null.
 *
 * Additive and nullable: rows written before this migration keep working, and the read side states
 * a fallback for both (see `toView` in repos/community-items.ts) rather than crashing on null.
 *
 * Number: 535 was taken by feature_flags, 536 is claimed for member-end-date (#1767) and 537 by
 * online_themes (C7), so this is 538.
 */
export const communityItemTitleVersionMigration: Migration = {
  id: 538,
  name: 'community-item-title-version',
  up(ctx) {
    ctx.addColumn('community_items', 'title', 'TEXT')
    ctx.addColumn('community_items', 'version', 'INTEGER')
  },
}
