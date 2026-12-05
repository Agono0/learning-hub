# Fixed-layout reader port: where to start

Working note for the next run. Delete this file before the PR opens; it is not part of the feature.

## Why the chain is deep

Main's book payload carries chapters and no pages. Nothing in apps calls `detectLayout`. There is no
page route. So the reader cannot show a fixed-layout book until the page data exists, which means the
ingest is the step that decides whether the feature works at all, not a middle step.

## Order

1. Migration and schema: `reading-book.ts`, `reading-book-pages.ts` (from `origin/p4/reading-fixed-next`),
   renumbered above the current ceiling and registered in ascending order. `check:migration-order` must pass.
2. Repo: `packages/db/src/repos/reading-book.ts` and the `reading.ts` additions (`listBookPages`).
3. Ingest: populate `book_pages` when the source is a fixed-layout EPUB, using main's
   `packages/core/src/reading/epub-fixed.ts` `detectLayout` and `planPages`. Main's file is the
   implementation of record; do not port the branch's copy.
4. Book payload and page route: extend `ReaderBookResponse` with `layout` and `pages`; add
   `/api/reading/[id]/page/[ordinal]` and its handler.
5. Reader: branch on `layout === 'fixed'` inside main's `ReaderBook`, render `FixedLayoutSpread`
   (already on this branch) instead of the reflow text. Do not replace `ReaderBook` or `ReaderChrome`.
6. Search: `ReaderSearchSheet` (already on this branch) fed by `book-search.ts`, mounted from the chrome.
7. Strings: en and ar for every user-facing string added, `check:i18n` and `check:arabic` no worse than main.
8. Tests at each step, not at the end.

## Already on this branch

`reader-fixed.ts`, `reader-zoom.ts`, `book-search.ts` and their tests (71 green), exported from
`packages/core/src/index.ts`. `FixedLayoutSpread.tsx` and `ReaderSearchSheet.tsx` are copied but not
yet wired to anything.

## PR

One PR, features listed in a comment by name: fixed-layout book reading, search inside a book.
