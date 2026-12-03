import type { Migration } from './runner'

/**
 * 533, a page's own footer line and header date (spec 06 DSG-14600, DSG-14201).
 *
 *   workspace_pages.footer       one short line at the end of the page, null when there is none.
 *   workspace_pages.header_date  the day the person put under the header line, as YYYY-MM-DD, or null.
 *
 * Additive: both columns are nullable and a page that never sets them reads null, so nothing existing
 * changes shape. (The spec named migration 040; that number was taken long ago by notes-import.)
 */
export const pageFooterHeaderDateMigration: Migration = {
  id: 533,
  name: 'page-footer-header-date',
  up(ctx) {
    ctx.addColumn('workspace_pages', 'footer', 'TEXT')
    ctx.addColumn('workspace_pages', 'header_date', 'TEXT')
  },
}
