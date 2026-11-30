/**
 * 061, link fragments and embeds (links bundle, Obsidian parity).
 *
 * The page link index gains the heading a link points into (`[[Page#Heading]]`)
 * and whether it is an embed (`![[Page]]`). Additive columns on a derived
 * index: they default to "no heading, not an embed", and the index is rebuilt
 * from page bodies on every write, so old rows stay valid.
 */
import type { Migration } from './runner'

export const linkFragmentsMigration: Migration = {
  id: 61,
  name: 'link-fragments',
  up(ctx) {
    const cols = ctx.raw.prepare(`PRAGMA table_info("workspace_page_links")`).all() as Array<{
      name: string
    }>
    const has = (n: string) => cols.some((c) => c.name === n)
    if (!has('target_heading'))
      ctx.raw.exec(`ALTER TABLE "workspace_page_links" ADD COLUMN "target_heading" TEXT`)
    if (!has('is_embed'))
      ctx.raw.exec(
        `ALTER TABLE "workspace_page_links" ADD COLUMN "is_embed" INTEGER NOT NULL DEFAULT 0`,
      )
  },
}
