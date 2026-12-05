# 06.284 Page designer: a page the user cannot save

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The local draft after a crash is DSG-5700, a page that will not open is DSG-12700, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-28400 A page the user cannot save

- **Parent / sub-features:** child of DSG-5700, children DSG-28400.1 (the failure), DSG-28400.2 (the user), DSG-28400.3 (limits)
- **What it does:** Keeps the user's own work on screen when a save fails, and never loses an edit to a failed save.
- **Rules and edge cases:**
  - 1. A failed save leaves the user's own edits on screen, on the rule in DSG-5700.
  - 2. The app never clears the page back to its stored version after a failed save, on the rule in DSG-28404.
  - 3. A user whose save failed sees a plain line that says so and what to try, on the rule in DSG-28400.
  - 4. The app never loses an edit to a failed save when the user closes the page, on the rule in DSG-28400.
  - 5. A user who retries a save sees the same page saved, on the rule in DSG-28400.
  - 6. The app never counts a failed save as a saved page, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user whose save failed and who reloads sees the local draft offered, on the rule in DSG-28401.
- **Data:** the page's own blocks and the local draft.
- **API and events:** none.
- **UI:** the page; states: save failed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-5700.
- **Acceptance:**
  - [ ] Edits kept on screen.
  - [ ] Nothing cleared.
  - [ ] Plain line.
  - [ ] Draft kept on close.
  - [ ] Retry works.
- **Test plan:** unit (failure path), manual script (save a page with the connection cut).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own blocks at commit 37105ab and no rule covers a save that fails.
- **Arabic and RTL:** Direction independent.

### DSG-28401 A draft the user brings back after a failed save

- **Parent / sub-features:** child of DSG-28400, children DSG-28401.1 (the draft), DSG-28401.2 (the user), DSG-28401.3 (limits)
- **What it does:** Offers the local draft after a failed save and never replaces the stored page without the user choosing it.
- **Rules and edge cases:**
  - 1. A local draft after a failed save is offered when the page opens, on the rule in DSG-5700.
  - 2. The app never replaces the stored page with a draft on its own, on the rule in DSG-28404.
  - 3. A user who brings the draft back sees the words they typed, on the rule in DSG-28401.
  - 4. The app never merges a draft into the stored page, on the rule in DSG-28401.
  - 5. A user who discards the draft keeps the stored page as it was, on the rule in DSG-28400.
  - 6. The app never keeps a draft after the user discards it, on the rule in DSG-28401.
  - 7. A user who brings a draft back on another device does not see it there, on the rule in DSG-28401.
- **Data:** the page and the local draft.
- **API and events:** none.
- **UI:** the page; states: draft offered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-28400.
- **Acceptance:**
  - [ ] Draft offered.
  - [ ] Nothing replaced alone.
  - [ ] Words back.
  - [ ] Nothing merged.
  - [ ] Discard works.
- **Test plan:** unit (draft path), manual script (fail a save, close the page, and open it again).
- **Sources:** our design.
- **Baseline:** no rule covers a draft the user brings back after a failed save at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28402 A save that fails on one block

- **Parent / sub-features:** child of DSG-28400, children DSG-28402.1 (the block), DSG-28402.2 (the user), DSG-28402.3 (limits)
- **What it does:** Names the block a save could not keep and saves the rest, and never hides which block is at fault.
- **Rules and edge cases:**
  - 1. A save that fails on one block names that block, on the rule in DSG-28400.
  - 2. The app never hides which block the save could not keep, on the rule in DSG-28404.
  - 3. A user who sees the named block can fix it and save again, on the rule in DSG-28402.
  - 4. The app never drops the named block to make the save work, on the rule in DSG-28402.
  - 5. A user whose other blocks saved sees them stored, on the rule in DSG-28400.
  - 6. The app never counts a partly saved page as fully saved, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who fixes the block sees the whole page saved, on the rule in DSG-28402.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: one block unsaved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-28400.
- **Acceptance:**
  - [ ] Block named.
  - [ ] Nothing hidden.
  - [ ] Fix and save works.
  - [ ] Block kept.
  - [ ] Rest stored.
- **Test plan:** unit (block path), manual script (put data a block refuses into it and save).
- **Sources:** our design.
- **Baseline:** no rule covers a save that fails on one block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28403 A save the user retries after a while

- **Parent / sub-features:** child of DSG-28400, children DSG-28403.1 (the retry), DSG-28403.2 (the user), DSG-28403.3 (limits)
- **What it does:** Saves the user's own edits when they retry after a while, and never keeps a stale version over a newer one.
- **Rules and edge cases:**
  - 1. A retry after a while saves the user's own edits, on the rule in DSG-28400.
  - 2. The app never saves over a newer version from another person without saying so, on the rule in DSG-28404.
  - 3. A user who retries after another person edited sees both sets of changes named, on the rule in DSG-28403.
  - 4. The app never picks one set of changes for the user, on the rule in DSG-28403.
  - 5. A user who retries with nothing changed elsewhere sees the save go through, on the rule in DSG-28400.
  - 6. The app never counts a retry as a second edit, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who retries after the page was deleted sees the plain line and their own words kept, on the rule in DSG-28403.
- **Data:** the page's own blocks and versions.
- **API and events:** none.
- **UI:** the page; states: retry after a while.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-28400.
- **Acceptance:**
  - [ ] Edits saved.
  - [ ] Nothing overwritten silently.
  - [ ] Both change sets named.
  - [ ] Nothing picked for the user.
  - [ ] Words kept after a delete.
- **Test plan:** unit (retry path), manual script (fail a save, have another person edit, then retry).
- **Sources:** our design.
- **Baseline:** no rule covers a save the user retries after a while at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28404 What a failed save never changes

- **Parent / sub-features:** child of DSG-28400, children DSG-28404.1 (the limits), DSG-28404.2 (the user), DSG-28404.3 (limits)
- **What it does:** Keeps a failed save a save that did not happen, and never a change to the stored page, another person's work, or the page's own history.
- **Rules and edge cases:**
  - 1. A failed save never changes the stored page, on the rule in `packages/db/src/repos/canvas.ts`.
  - 2. A failed save never changes the page's own history, on the rule in DSG-28400.
  - 3. A failed save never changes another person's own edits, on the rule in DSG-28403.
  - 4. A failed save never changes who can see the page, on the rule in DSG-28404.
  - 5. A failed save never changes the page's own title or cover, on the rule in DSG-28400.
  - 6. A failed save never changes the local draft's own words, on the rule in DSG-28401.
  - 7. A failed save never changes what a guest sees, on the rule in DSG-28404.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any failed save.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-28400.
- **Acceptance:**
  - [ ] Stored page kept.
  - [ ] History kept.
  - [ ] Others' edits kept.
  - [ ] Reach kept.
  - [ ] Guest view kept.
- **Test plan:** unit (no stored change), manual script (fail a save and compare the stored page).
- **Sources:** our design.
- **Baseline:** no rule covers what a failed save never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
