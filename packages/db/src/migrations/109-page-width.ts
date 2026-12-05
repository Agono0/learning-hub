/**
 * 109, a page at a chosen width (spec 135, DSG-13500).
 *
 * Reserved number: 109 was assigned to the L3 block designer lane. Additive.
 *
 *   workspace_pages.width  the chosen width in px (480 to 1200), null for the default.
 */
import type { Migration } from './runner'

export const pageWidthMigration: Migration = {
  id: 109,
  name: 'page-width',
  up(ctx) {
    ctx.addColumn('workspace_pages', 'width', 'INTEGER')
  },
}
