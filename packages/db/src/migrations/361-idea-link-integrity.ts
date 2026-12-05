import type { Migration } from './runner'

/**
 * 361, idea link integrity (lane A16, spec 32 file 03, IDE-106).
 *
 * `idea_links` had no uniqueness: connecting the same two ideas with the same type twice made two
 * rows, and a link from an idea to itself was storable. The board now has a UI that creates links,
 * so the table enforces what the repository and the route promise.
 *
 * Idempotent, additive in effect:
 * - delete self links (`from_idea_id = to_idea_id`), which carry no meaning;
 * - keep the oldest row of each (from, to, type) group and delete the later copies;
 * - add the unique index `idea_links_edge_uq` on (from_idea_id, to_idea_id, type).
 */
export const ideaLinkIntegrityMigration: Migration = {
  id: 361,
  name: 'idea-link-integrity',
  up(ctx) {
    if (!ctx.hasTable('idea_links')) return
    ctx.raw.exec(`DELETE FROM "idea_links" WHERE "from_idea_id" = "to_idea_id";`)
    ctx.raw.exec(`DELETE FROM "idea_links" WHERE "id" NOT IN (
      SELECT MIN("id") FROM "idea_links" GROUP BY "from_idea_id", "to_idea_id", "type"
    );`)
    ctx.createIndex('idea_links_edge_uq', 'idea_links', ['from_idea_id', 'to_idea_id', 'type'], {
      unique: true,
    })
  },
}
