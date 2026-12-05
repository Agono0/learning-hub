# 45.01 Memory palace: list, loci builder and walk-through

**Status:** reachable - `apps/web/app/palace/page.tsx` exists and the import graph reaches it; `packages/core/tests/memory.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Repo read on branch `docs/product-spec-1`, code read at `main` 3f6964447995e8a7b70dfbe5e2dd07ff91421b29. Template: `../00-entry-template.md`. This file specs the 2D memory palace as shipped on the `/palace` page and its two API routes. The 3D view of a palace is in `02-3d-palace-studio.md`. A mnemonic on a card only names a palace as plain text (see 10-learning-integration/53-a-mnemonic-on-a-card.md, which this file does not change).

### SPR-101 Palace list, create and delete

- **Parent / sub-features:** none in this folder; children SPR-102 (loci), SPR-103 (walk-through)
- **What it does:** The `/palace` page lists every memory palace with its loci count, creates a new palace from a name, and deletes a palace after a confirmation dialog. A new palace opens in the builder at once. Rooms are part of the stored layout but the page never lets the user add them.
- **Rules and edge cases:**
  1. `GET /api/palace` returns `{ palaces }`, each item `{ palace, items }`, ordered by palace name ascending. Items are in walk order.
  2. `POST /api/palace` takes `name` (trimmed, at least 1 character), optional `description`, optional `rooms: { name, emoji? }[]`. It answers 201 with `{ ok, palace, items: [] }`. A room with no emoji is stored with a door emoji.
  3. The page always posts `rooms: []`, so every palace made in the UI has an empty `layout.rooms`.
  4. The create button is disabled while the name field is blank.
  5. `DELETE /api/palace/[id]` rejects a non-positive or non-integer id with 400 `invalid id`. AS-BUILT: it answers `{ ok: true }` even when no palace had that id, because the handler ignores the boolean that `deletePalace` returns.
  6. Delete removes the palace's items and the palace in one transaction and records a sync tombstone for table `palaces`. The `palace_3d_scenes` row for the palace declares `ON DELETE CASCADE` on its foreign key.
  7. The delete call only fires from the dialog action, never from the trash icon alone.
- **Data:** table `palaces` (`id`, `name`, `description`, `layout` JSON `{ rooms: { name, emoji }[] }`, `createdAt`). Full-text index `fts_palaces` exists (migration 018).
- **API and events:** `GET` and `POST /api/palace`, `DELETE /api/palace/[id]`. No events.
- **UI:** left column with a name input, "Create palace", a skeleton while loading, and the empty state "No palaces yet". A load failure shows the callout "Couldn't load palaces" with "Try again". A header link opens `/palace-3d`.
- **Repo placement:** `apps/web/app/palace/page.tsx`, `apps/web/src/server/handlers/palace/route.ts`, `apps/web/src/server/handlers/palace/[id]/route.ts`, `packages/db/src/repos/memory.ts` (`listPalaces`, `createPalace`, `deletePalace`), `packages/db/src/schema.ts` (`palaces`).
- **Dependencies:** SPR-102, SPR-201 (scene cascade).
- **Acceptance:**
  - [ ] Creating "Home" returns 201 and the palace appears in the list with 0 loci.
  - [ ] A palace made in the UI has `layout.rooms` equal to an empty list.
  - [ ] Deleting a palace removes its loci and its saved 3D scene.
  - [ ] Deleting an id that does not exist currently answers `{ ok: true }` (AS-BUILT, a change here must update this entry).
- **Test plan:** handler tests for create, list order and the 400 on a bad id; repo test for the cascade; manual script: create, open, delete with the dialog cancelled and confirmed.
- **Sources:** `apps/web/app/palace/page.tsx`, both palace handlers, `packages/db/src/repos/memory.ts`, `packages/db/src/schema.ts` (read, verified).
- **Baseline:** [x] `apps/web/app/palace/page.tsx` and `packages/db/src/repos/memory.ts`.
- **Arabic and RTL:** the page copy is English only in the code read. Palace and locus names are free text and take the direction of their own script. The list rows use `text-left` classes, so the row text does not mirror in a right-to-left page.

### SPR-102 Loci builder: one ordered list, saved as a whole

- **Parent / sub-features:** SPR-101; children none
- **What it does:** Opening a palace shows its loci as a numbered list. Each locus has a name (the place, such as "front door"), a vivid image text, and an optional attached card chosen from a dropdown. The user adds, edits and removes rows, then presses Save. Save replaces the palace's whole locus set. Order in the list is the walk order.
- **Rules and edge cases:**
  1. `PATCH /api/palace/[id]` accepts `name`, `description` and `items`. When `items` is present, the repository deletes every existing locus of the palace and inserts the new list inside one transaction. When it is absent, loci are untouched.
  2. Each item needs `lociIndex` (integer, 0 or more) and `name`. `vividImage` and `cardId` are optional and nullable. The page rewrites `lociIndex` to the row position on every save, so gaps and duplicates cannot reach the database from the UI.
  3. Names are trimmed on save. AS-BUILT: `PATCH` accepts an empty palace name and empty locus names, unlike `POST`, which requires a non-empty name.
  4. `cardId` has no foreign key in `palace_items`. A card that is later deleted leaves a dangling id. The builder shows `card N` for an id it cannot find among the cards it loaded.
  5. The card dropdown is filled from `GET /api/cards?limit=100`, so only the first 100 cards can be attached from this page.
  6. Responses return items sorted by `lociIndex` ascending through `palaceWalkOrder`.
  7. The repository also has `addPalaceLocus`, which appends at highest index plus 1. The palace routes read for this entry do not call it.
  8. An unknown palace id answers 404 `not found`.
- **Data:** table `palace_items` (`id`, `palaceId` cascade FK, `lociIndex`, `name`, `vividImage`, `cardId` with no FK), index `palace_items_palace_idx`.
- **API and events:** `GET /api/palace/[id]`, `PATCH /api/palace/[id]`. `GET` does not validate the id before the lookup. No events.
- **UI:** the builder panel with Save, "Walk through" (disabled with no loci), a hint "loci are walked in list order", a remove button per row labelled `Remove locus N`, and a placeholder that suggests an absurd image. The empty state is "No palace open".
- **Repo placement:** `apps/web/app/palace/page.tsx`, `apps/web/src/server/handlers/palace/[id]/route.ts`, `packages/db/src/repos/memory.ts` (`updatePalace`, `getPalaceWithItems`, `addPalaceLocus`), `packages/core/src/memory.ts` (`palaceWalkOrder`).
- **Dependencies:** SPR-101, card routes (`/api/cards`).
- **Acceptance:**
  - [ ] Saving a list of three loci stores indexes 0, 1, 2 in row order.
  - [ ] Removing the middle row and saving leaves two loci with indexes 0 and 1.
  - [ ] A `PATCH` with only `name` leaves the loci unchanged.
  - [ ] A card attached to a locus appears in the dropdown by id and front text.
- **Test plan:** repo test for replace-all inside a transaction (failure mid-way leaves the old set); handler test for 404 and for `items` absent; component test for index rewrite.
- **Sources:** `apps/web/app/palace/page.tsx`, `apps/web/src/server/handlers/palace/[id]/route.ts`, `packages/db/src/repos/memory.ts`, `packages/core/src/memory.ts` (read, verified).
- **Baseline:** [x] `packages/db/src/repos/memory.ts` `updatePalace`.
- **Arabic and RTL:** locus names and vivid images are free text, saved as typed. The numbered badge and the row layout do not mirror in the code read.

### SPR-103 Walk-through review mode

- **Parent / sub-features:** SPR-102
- **What it does:** "Walk through" opens a full-screen overlay that visits the loci in list order. For each locus it shows the position (`locus 3 / 7`), the locus name and the vivid image. If a card is attached, it shows the card front, then the back after a reveal. The user steps forward or back with keys or buttons. Nothing is graded and nothing is saved.
- **Rules and edge cases:**
  1. Keys: Space or Right arrow reveals first, then moves to the next locus, and on the last locus closes the overlay. Left arrow goes back one locus and hides the answer. Escape closes.
  2. A locus with no attached card has nothing to reveal, but the first Space press still counts as a reveal press. AS-BUILT: the user presses Space twice to leave such a locus, while the "next locus" button moves at once.
  3. Moving to another locus always hides the previous answer.
  4. The overlay ignores the walk if the list is empty (the button is disabled with no loci).
  5. No rating, no FSRS review, no log row and no event is written. A walk does not change any card schedule.
  6. The walk uses the unsaved draft list on screen, not the saved palace, so unsaved edits are walked.
- **Data:** none written. Reads the in-memory draft `{ name, vividImage, card }[]`.
- **API and events:** none. The cards come from the picker query (`/api/cards?limit=100`).
- **UI:** dark full-screen overlay, exit button labelled "exit (esc)", "reveal (space)", "hide", "back", "next locus" or "finish walk".
- **Repo placement:** `WalkThrough` function in `apps/web/app/palace/page.tsx`, `palaceWalkOrder` in `packages/core/src/memory.ts`.
- **Dependencies:** SPR-102.
- **Acceptance:**
  - [ ] Space on a locus with a card reveals the back, a second press moves on.
  - [ ] Left arrow on the first locus does nothing.
  - [ ] Finishing a walk writes no review and changes no due date.
  - [ ] Escape closes the overlay from any locus.
- **Test plan:** component test with a fake key stream for a card locus and a bare locus; assertion that no network call is made during a walk.
- **Sources:** `apps/web/app/palace/page.tsx` (`WalkThrough`), `packages/core/src/memory.ts` (read, verified).
- **Baseline:** [~] works as a viewer, `apps/web/app/palace/page.tsx`. There is no scheduling or grading, so it does not count as a review.
- **Arabic and RTL:** Left and Right arrows keep the same meaning in a right-to-left page (back and forward do not swap). Overlay text is centered and takes the direction of the locus text.
