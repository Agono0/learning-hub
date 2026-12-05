# 06.295 Page designer: a page the user copies from a page someone shared

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page handed to a reviewer who cannot edit is DSG-25400, copying blocks between pages is DSG-8100, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-29500 A page the user copies from a page someone shared

- **Parent / sub-features:** child of DSG-25400, children DSG-29500.1 (the copy), DSG-29500.2 (the user), DSG-29500.3 (limits)
- **What it does:** Makes the user their own page from a page shared with them, and never changes the page it came from.
- **Rules and edge cases:**
  - 1. A copy becomes the user's own page with its own address, on the rule in DSG-25400.
  - 2. The app never changes the shared page the copy came from, on the rule in DSG-29504.
  - 3. A user who copies a page sees it in their own list at once, on the rule in DSG-29500.
  - 4. The app never keeps the copy tied to the other person's own edits, on the rule in DSG-29504.
  - 5. A user who copies a page with pictures sees the pictures in the copy, on the rule in DSG-26200.
  - 6. The app never counts a copy as a share of the original, on the rule in DSG-26800.
  - 7. A user whose copy is later edited sees the other person's page as it was, on the rule in DSG-29500.
- **Data:** the page's own blocks and its address.
- **API and events:** none.
- **UI:** the shared page; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-25400.
- **Acceptance:**
  - [ ] Own page with its own address.
  - [ ] Original unchanged.
  - [ ] In the user's list.
  - [ ] Pictures copied.
  - [ ] Not counted as a share.
- **Test plan:** unit (copy path), manual script (copy a shared page and edit the copy).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own data at commit 37105ab and no rule covers copying a shared page.
- **Arabic and RTL:** The copy keeps each block's own direction as the original had it.

### DSG-29501 A copy of a page with blocks the user cannot edit

- **Parent / sub-features:** child of DSG-29500, children DSG-29501.1 (the locked blocks), DSG-29501.2 (the user), DSG-29501.3 (limits)
- **What it does:** Copies a page whose blocks the other person locked, and never leaves the copy with blocks the user cannot change.
- **Rules and edge cases:**
  - 1. A copy of a page with locked blocks gives the user every block unlocked, on the rule in DSG-29500.
  - 2. The app never leaves a copy with a lock the other person set, on the rule in DSG-29504.
  - 3. A user who copies sees a plain line about which blocks were locked, on the rule in DSG-29501.
  - 4. The app never unlocks the blocks on the original page, on the rule in DSG-15000.
  - 5. A user who edits a block that was locked sees it save as any other, on the rule in DSG-29500.
  - 6. The app never counts an unlocked block as a changed one, on the rule in DSG-29504.
  - 7. A user who copies again later sees the same line for the same blocks, on the rule in DSG-29501.
- **Data:** the page's own blocks and their locks.
- **API and events:** none.
- **UI:** the shared page; states: locked blocks.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29500.
- **Acceptance:**
  - [ ] Copy fully editable.
  - [ ] No inherited lock.
  - [ ] Locked blocks named.
  - [ ] Original locks kept.
  - [ ] Edits save.
- **Test plan:** unit (locked path), manual script (copy a page with locked blocks and edit one).
- **Sources:** our design.
- **Baseline:** no rule covers a copy of a page with blocks the user cannot edit at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-29502 A copy of a page that is too large for the user's own space

- **Parent / sub-features:** child of DSG-29500, children DSG-29502.1 (the space), DSG-29502.2 (the user), DSG-29502.3 (limits)
- **What it does:** Says a page is too large for the user's own space before it copies, and never leaves half a page behind.
- **Rules and edge cases:**
  - 1. A copy that would not fit is refused before it starts, on the rule in DSG-29500.
  - 2. The app never leaves half a copied page in the user's list, on the rule in DSG-29504.
  - 3. A user who sees the refusal can free space and try again, on the rule in DSG-29502.
  - 4. The app never deletes another page of the user's to make room, on the rule in DSG-29502.
  - 5. A user who frees space sees the copy arrive whole, on the rule in DSG-29500.
  - 6. The app never counts a refused copy as a copy, on the rule in DSG-29504.
  - 7. A user whose space is nearly full sees how much the copy would need, on the rule in DSG-29502.
- **Data:** the page's own blocks and the user's own space.
- **API and events:** none.
- **UI:** the shared page; states: no room.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29500.
- **Acceptance:**
  - [ ] Refused before starting.
  - [ ] Nothing half copied.
  - [ ] Try again offered.
  - [ ] Nothing deleted for room.
  - [ ] Size shown.
- **Test plan:** unit (space path), manual script (copy a large page with little space left).
- **Sources:** our design.
- **Baseline:** no rule covers a copy that will not fit in the user's own space at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-29503 A copy of a page someone later stops sharing

- **Parent / sub-features:** child of DSG-29500, children DSG-29503.1 (the closed share), DSG-29503.2 (the user), DSG-29503.3 (limits)
- **What it does:** Keeps a copy working after the other person stops sharing the page, and never takes the copy away.
- **Rules and edge cases:**
  - 1. A copy keeps working after the original is no longer shared, on the rule in DSG-29500.
  - 2. The app never takes a copy away because a share closed, on the rule in DSG-29504.
  - 3. A user whose share closed sees their own copy as it was, on the rule in DSG-29503.
  - 4. The app never shows the user the original page after a share closes, on the rule in DSG-29503.
  - 5. A user who opens the original's address sees one plain line, on the rule in DSG-29500.
  - 6. The app never counts a copy as still shared with the other person, on the rule in DSG-29504.
  - 7. A user whose copy is opened by the other person sees nothing of theirs, on the rule in DSG-29503.
- **Data:** the page's own blocks and the share.
- **API and events:** none.
- **UI:** the user's own page; states: share closed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29500.
- **Acceptance:**
  - [ ] Copy keeps working.
  - [ ] Nothing taken away.
  - [ ] Copy as it was.
  - [ ] Original closed.
  - [ ] Not shared back.
- **Test plan:** unit (closed share path), manual script (copy a page, then have the owner stop sharing it).
- **Sources:** our design.
- **Baseline:** no rule covers a copy of a page someone later stops sharing at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-29504 What a copy never changes

- **Parent / sub-features:** child of DSG-29500, children DSG-29504.1 (the limits), DSG-29504.2 (the user), DSG-29504.3 (limits)
- **What it does:** Keeps a copy a page of the user's own, and never a change to the page it came from or to who can read that page.
- **Rules and edge cases:**
  - 1. A copy never changes the original page's own blocks, on the rule in DSG-3400.
  - 2. A copy never changes who the original page is shared with, on the rule in DSG-26800.
  - 3. A copy never changes the original page's own title or address, on the rule in DSG-29504.
  - 4. A copy never changes the other person's own comments on the original, on the rule in DSG-4400.
  - 5. A copy never changes what a search finds for the original page, on the rule in DSG-27900.
  - 6. A copy never changes the other person's own account, on the rule in DSG-29504.
  - 7. A copy never changes the user's own other pages, on the rule in DSG-29504.
- **Data:** none.
- **API and events:** none.
- **UI:** the shared page; states: any copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own data.
- **Dependencies:** DSG-29500.
- **Acceptance:**
  - [ ] Original kept.
  - [ ] Share kept.
  - [ ] Title kept.
  - [ ] Comments kept.
  - [ ] Other pages kept.
- **Test plan:** unit (no stored change on the original), manual script (copy a page and compare both).
- **Sources:** our design.
- **Baseline:** no rule covers what a copy never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
