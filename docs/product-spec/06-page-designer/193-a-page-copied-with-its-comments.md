# 06.193 Page designer: a page copied with its comments

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Copying a page as the base is DSG-5200 and comment threads on blocks are DSG-2100. Copies are made through `packages/db/src/repos/canvas.ts`.

### DSG-19300 A page copied with its comments

- **Parent / sub-features:** child of DSG-5200, children DSG-19300.1 (the copy), DSG-19300.2 (the comments), DSG-19300.3 (limits)
- **What it does:** Keeps a copy's own blocks without carrying the original's comment threads onto them.
- **Rules and edge cases:**
  - 1. A copy of a page holds its blocks and the app never carries the original's comments with them, on the rule in DSG-2100.
  - 2. The app keeps the copy's own name as the user sets it.
  - 3. The app never shares the copy's access list with the original's, on the rule in DSG-4200.
  - 4. The app never shows a line about comments left behind.
  - 5. The app keeps the copy's own history empty at the start, on the rule in DSG-2200.
  - 6. The app never copies a guest link with a page, on the rule in DSG-2900.
  - 7. A user who copies a page twice gets two copies with their own names.
- **Data:** the page and its blocks.
- **API and events:** none.
- **UI:** the page menu; states: copied.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-5200, DSG-2100, DSG-4200.
- **Acceptance:**
  - [ ] Blocks copied.
  - [ ] No comments carried.
  - [ ] Own access list.
  - [ ] Empty history.
  - [ ] No guest link copied.
- **Test plan:** unit (copy with comments), manual script (copy a page that has comments).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` copies pages at commit 37105ab and no rule covers comments on a copy.
- **Arabic and RTL:** The copy keeps the page's own direction.

### DSG-19301 A copy whose original still changes

- **Parent / sub-features:** child of DSG-19300, children DSG-19301.1 (the change), DSG-19301.2 (the copy), DSG-19301.3 (limits)
- **What it does:** Keeps a change to the original out of the copy.
- **Rules and edge cases:**
  - 1. A change to the original page never reaches the copy and the app never shows the two as one page.
  - 2. The app keeps the copy's own blocks as they were when it was made.
  - 3. The app never marks the copy as out of date.
  - 4. The app keeps each page's own name and its own address.
  - 5. The app never shows a line about an original.
  - 6. The app keeps the copy's own comments, on the rule in DSG-18000.
  - 7. A user who deletes the original keeps the copy.
- **Data:** the copy's blocks.
- **API and events:** none.
- **UI:** the page screen; states: copy.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19300, DSG-18000.
- **Acceptance:**
  - [ ] No change reaches the copy.
  - [ ] Blocks kept.
  - [ ] Names and addresses apart.
  - [ ] Copy's comments kept.
  - [ ] Copy survives the original.
- **Test plan:** unit (copy independence), manual script (copy a page, change the original, open the copy).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a copy whose original changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19302 A copy a guest can read

- **Parent / sub-features:** child of DSG-19300, children DSG-19302.1 (the guest), DSG-19302.2 (the copy), DSG-19302.3 (limits)
- **What it does:** Keeps a guest's access to the original from reaching the copy.
- **Rules and edge cases:**
  - 1. A guest who may read the original sees nothing of the copy and the app never opens it from the original's link.
  - 2. The app keeps the copy's own access list as its owner set it.
  - 3. The app never shows the copy in the original's own page or comments.
  - 4. The app never tells a guest that the page was copied.
  - 5. The app keeps the original's guest link opening the original, on the rule in DSG-18100.
  - 6. The app never shows a line about a copy to a guest.
  - 7. A copy shared later opens on its own link and not the original's.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest page; states: copy shared separately.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19300, DSG-18100.
- **Acceptance:**
  - [ ] Guest sees nothing of the copy.
  - [ ] Copy's own access list.
  - [ ] No line to a guest.
  - [ ] Original link still works.
  - [ ] Copy opens on its own link.
- **Test plan:** unit (copy access), manual script (copy a shared page and open the original link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest and a copied page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19303 A copy of a page that holds an old block

- **Parent / sub-features:** child of DSG-19300, children DSG-19303.1 (the old block), DSG-19303.2 (the copy), DSG-19303.3 (limits)
- **What it does:** Keeps an old block's own text whole when a page holding it is copied.
- **Rules and edge cases:**
  - 1. A copy of a page holding an old block kind keeps that block's own text as plain text, on the rule in DSG-18900.
  - 2. The app keeps the block's own place among the copy's blocks.
  - 3. The app never converts the old block in the copy.
  - 4. The app never drops the block from the copy.
  - 5. The app never shows a line about an old block in a copy.
  - 6. The app keeps the copy's own count of blocks equal to the original's.
  - 7. A user who edits the copy's old block changes only the copy.
- **Data:** the copy's blocks.
- **API and events:** none.
- **UI:** the page screen; states: copy with an old block.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19300, DSG-18900.
- **Acceptance:**
  - [ ] Old block kept as text.
  - [ ] Place kept.
  - [ ] No conversion.
  - [ ] Same block count.
  - [ ] Edits stay in the copy.
- **Test plan:** unit (copy with an old block), manual script (copy a page that holds a block of a removed kind).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a copy holding an old block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19304 What a copy never does

- **Parent / sub-features:** child of DSG-19300, children DSG-19304.1 (no link), DSG-19304.2 (no report), DSG-19304.3 (limits)
- **What it does:** Keeps a copy from sharing access, reporting the original or carrying a guest link.
- **Rules and edge cases:**
  - 1. A copy never carries the original's guest link or its access list, on the rule in DSG-19300.
  - 2. The app never opens the original from the copy's own address.
  - 3. The app never reports that a page was copied.
  - 4. The app never tells a guest or a commenter that a page was copied.
  - 5. The app never marks the original as archived because it was copied.
  - 6. The app never copies a page the user may not read.
  - 7. The help states in one sentence that a copy is a page of its own.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-19300.
- **Acceptance:**
  - [ ] No link carried.
  - [ ] No access carried.
  - [ ] Nothing reported.
  - [ ] Original not archived.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (copy a shared page and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a copy may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
