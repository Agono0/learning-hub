import type { Migration } from './runner'

/**
 * 611, a community item's title and version (spec SOC-701; the marketplace governance screen needs
 * both fields to show a listing and to say what a copy is a copy of).
 *
 *   community_items.title    what the person publishing called it, as they wrote it, or null.
 *   community_items.version  the item's own version at the moment it was shared, or null.
 *
 * Additive and nullable: rows written before this migration keep working, and the read side states
 * a fallback for both (see `toView` in repos/community-items.ts) rather than crashing on null.
 *
 * Number: 611, the first number above main's highest (610, online_themes) when this landed.
 */
export const communityItemTitleVersionMigration: Migration = {
  id: 611,
  name: 'community-item-title-version',
  up(ctx) {
    ctx.addColumn('community_items', 'title', 'TEXT')
    ctx.addColumn('community_items', 'version', 'INTEGER')
  },
}
