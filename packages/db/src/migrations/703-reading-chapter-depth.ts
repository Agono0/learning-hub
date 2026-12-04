import type { Migration } from './runner'

/**
 * 703, the depth a chapter's book navigation nests it at (section 5 slice S5-RV5B).
 *
 * The importer now reads the book's own navigation document (the EPUB 3 nav, the EPUB 2 NCX), so a chapter's title
 * and nesting come from the tree the book declares instead of from whatever heading its XHTML happens to open with.
 * The nesting is one small fact per chapter, but it is not recoverable from the stored Markdown: the whole point is
 * that a headingless page still has a place in the tree. `reading_book_chapters.depth` keeps it, so a reopened book
 * draws the contents list the import drew without re-parsing the file.
 *
 * Additive and idempotent: one nullable column, no row rewritten, no backfill. A row written before this column
 * existed has NULL here, and the depth then comes from the chapter's own opening heading - the behavior every book
 * had before the navigation was read - so an older import opens unchanged.
 *
 * The number is 703: 701 is S5-RV5w's page_text_layers and 702 is S5-RV5x's chapter-sections migration; 703 is the
 * next free number in this section.
 */
export const readingChapterDepthMigration: Migration = {
  id: 703,
  name: 'reading-chapter-depth',
  up(ctx) {
    ctx.addColumn('reading_book_chapters', 'depth', 'INTEGER')
  },
}
