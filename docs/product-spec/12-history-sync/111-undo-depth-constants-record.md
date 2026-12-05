# 12.111 Undo depth: the five HISTORY_LIMIT constants

**Status:** reachable - `apps/web/src/server/handlers/spatial/attempts/route.ts` exists and the import graph reaches it; `packages/core/tests/designer-history-config.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 5a376f75 by reading the five modules named below, the package index, and every import of the symbol under `apps/`.

This entry is a record, not a cleanup. Nothing here was changed, and nothing here should be changed as tidying.

### HIS-1170 Five modules declare `HISTORY_LIMIT`, with three different values

- **Parent / sub-features:** parent HIS-1000, children HIS-1170.1 to HIS-1170.5
- **What it does:** Each of the five modules caps its own undo stack at its own number, so how far back a user can undo depends on which surface they are on.
- **Rules and edge cases:**
  1. `packages/core/src/designer/history-config.ts:23` sets `HISTORY_LIMIT = 50`, governing the designer's config history stack.
  2. `packages/core/src/layout-engine/history.ts:5` sets `HISTORY_LIMIT = 100`, governing layout-engine undo and redo.
  3. `packages/core/src/ink/editor.ts:27` sets `HISTORY_LIMIT = 100`, governing the ink editor's stroke history.
  4. `packages/core/src/blocks/document-history.ts:28` sets `HISTORY_LIMIT = 200`, governing document history for block documents.
  5. `packages/core/src/template-editor/history.ts:16` sets `HISTORY_LIMIT = 200`, governing template-editor undo and redo.
  6. Only document-history carries a comment at the constant: "How many steps are kept. Older steps fall off the front." The other four sites state nothing about why their number is what it is, and no file in the tree records a decision.
  7. The five are independent by construction. `HISTORY_LIMIT` is not re-exported from `packages/core/src/index.ts`, and no file under `apps/` imports it, so no surface can read one value under another's name and no import path can silently change the meaning of the symbol. The only similarly named symbol an app touches is `SPATIAL_HISTORY_LIMIT` from `packages/db`, at `apps/web/src/server/handlers/spatial/attempts/route.ts:9`.
- **Data:** none.
- **API and events:** none.
- **UI:** the undo depth of the designer's config history, the layout engine, the ink editor, document history, and the template editor.
- **Repo placement:** the five modules listed above.
- **Dependencies:** none.

### HIS-1170.1 What a change to one of these numbers means

- **What it does:** Nothing in the tree asks for these to agree, and nothing prevents them from diverging further.
- **Rules and edge cases:**
  1. A change to one of the five is a decision about that surface's undo depth, and it changes what a user can undo there.
  2. Unifying them is a product decision, not a refactor: it moves the undo depth of at least one surface, and at least one surface would lose reach.
  3. A reader who finds three values under one name should treat that as the current state, not as an oversight to correct in passing.
- **Data:** none.
- **API and events:** none.
- **UI:** the same five surfaces.
- **Repo placement:** the five modules listed above.
- **Dependencies:** HIS-1170
