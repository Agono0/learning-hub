import type { Migration } from './runner'

/**
 * 702, the section tree inside a stored chapter (section 5 slice S5-RV5x).
 *
 * An imported document kept its chapters but not the structure inside them: the contents list had one row per spine
 * file and nothing under it, and a Markdown import had no chapters at all. `reading_book_chapters.sections` holds the
 * chapter's own headings as JSON (`BookSection[]` from `reading/book-structure`), so the tree the importer read is the
 * tree the reader draws, after a reload and without re-parsing the book.
 *
 * Additive and idempotent: one nullable column, no row rewritten, no backfill. A row written before this column existed
 * has NULL here, and the reader reads the structure out of that chapter's own Markdown instead, so a book imported
 * yesterday opens with its sections today.
 *
 * The number is 702, not the next number on this branch: section 6 carries its own 684, 685 and 686 on
 * `feat/section-6-product-areas`, and S5-RV5w has 701, so two branches carrying different 684s would collide at the
 * merge. 702 is the next free number across both branches.
 */
export const readingChapterSectionsMigration: Migration = {
  id: 702,
  name: 'reading-chapter-sections',
  up(ctx) {
    ctx.addColumn('reading_book_chapters', 'sections', 'TEXT')
  },
}
