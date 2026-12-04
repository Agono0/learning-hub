# SHARED-EDITS — S5-RV5B (EPUB importer reads the book's own navigation tree)

Base: `origin/feat/section-5-reading-ambient-bundle` at `f3e342ec020904c519b6929dda76fc8a4ba6ac5c`
(`f3e342ec`, "chore(reading): delete the lane the legend no longer reads"). Fetched at 21:51 EET on 04 Dec 2026;
nothing newer was on the branch.

## New strings: none

This slice adds no user-facing copy. It touches the importer (`packages/core/src/ingest.ts`), a new pure parser
(`packages/core/src/reading/epub-nav.ts`), the book builder, the db package and two server files. No lane pair, so
`scripts/gen-lane-catalogs.mjs` has nothing to generate: no new lines in `en-lanes.ts`, `ar-lanes.ts`, `files.ts` or
`lane-loaders.ts`, and no lane registry, lane loader, baseline or wiring-backlog file is edited.

## Shared files edited (listed so parallel slices can merge by hand if needed)

- `packages/core/src/index.ts` — one barrel line added: `export * from './reading/epub-nav'` directly after the
  `reading/book-structure` line.
- `packages/core/src/ingest.ts` — `EpubChapter` gains optional `sections` and `depth`; `extractEpubBytes` reads the
  nav document (nav.xhtml first, NCX fallback) and applies its tree. Two existing comments reworded (nav/NCX are now
  inflated for reflowable books).
- `packages/core/src/reading/reader-book.ts` — `ChapterInput.depth` added; `BookChapter.depth` added; `contentsOf`
  draws the chapter row at the stored depth instead of re-deriving it. Heading-derived depth is unchanged when no
  depth is passed.
- `packages/db/src/schema.ts` — `reading_book_chapters` gains nullable `depth` (additive).
- `packages/db/src/migrations/index.ts` — migration 703 registered after 702 (import line + array entry, both
  adjacent to the 702 lines).
- `packages/db/src/repos/reading-book.ts` — `ChapterToStore.depth` added, `storeBook` writes it, `readChapterDepth`
  reader added.
- `apps/web/src/server/reading-book.ts` — `persistImportedBook` stores each chapter's depth; `ExtractedBook` carries
  the optional field.
- `apps/web/src/server/handlers/reading/book/route.ts` — the book route passes the stored depth back into
  `buildBook`, so a reopened book keeps the nav's nesting. No component, style or string changed: the contents sheet
  already renders `toc` depths, so no render-preview shots apply to this slice (no visible surface changed).

## Migration

`packages/db/src/migrations/703-reading-chapter-depth.ts` — one nullable INTEGER column, idempotent, no backfill
(NULL means "depth comes from the opening heading", the behavior every stored book already has). 701 is
page_text_layers, 702 is chapter sections; 703 is the next free number in the section. `check:migration-order`
passes (390 entries, strictly increasing).
