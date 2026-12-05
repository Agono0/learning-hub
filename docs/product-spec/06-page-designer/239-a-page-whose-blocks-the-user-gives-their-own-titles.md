# 06.239 Page designer: a page whose blocks the user gives their own titles

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page's own outline is DSG-14500, a heading the user turns into its own page is DSG-202, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-23900 A page whose blocks the user gives their own titles

- **Parent / sub-features:** child of DSG-14500, children DSG-23900.1 (the title), DSG-23900.2 (the reader), DSG-23900.3 (limits)
- **What it does:** Lets a user name a block so it reads as a title above its own content, and never makes that name part of the block's own text.
- **Rules and edge cases:**
  - 1. A block's own title shows above the block and the app never puts it inside the block's own text, on the rule in DSG-14500.
  - 2. The app never makes a title a heading of the page unless the user says so, on the rule in DSG-23901.
  - 3. A reader who copies the block copies its title with it, on the rule in DSG-21304.
  - 4. The app never counts a title's own words in the block's own count, on the rule in DSG-16104.
  - 5. A block with no title shows nothing above it and the app never fills one in.
  - 6. The app never changes a title's own words when the block's own kind changes, on the rule in DSG-8800.
  - 7. A page printed with titles prints each one above its block, on the rule in DSG-20104.
- **Data:** the block's own title.
- **API and events:** none.
- **UI:** the page; states: with a title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's title.
- **Dependencies:** DSG-14500.
- **Acceptance:**
  - [ ] Title above.
  - [ ] Not inside the text.
  - [ ] Copied with it.
  - [ ] Not counted.
  - [ ] Printed above.
- **Test plan:** unit (title stored), manual script (give a block a title and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a block's own title.
- **Arabic and RTL:** The title follows the page's own direction.

### DSG-23901 A title the app uses in the outline

- **Parent / sub-features:** child of DSG-23900, children DSG-23901.1 (the outline), DSG-23901.2 (the reader), DSG-23901.3 (limits)
- **What it does:** Lets a user make a block's own title a heading in the page's outline, and never adds one without their say.
- **Rules and edge cases:**
  - 1. A title the user marks as a heading appears in the page's outline, on the rule in DSG-14500.
  - 2. The app never puts a title in the outline that the user did not mark, on the rule in DSG-23900.
  - 3. A title's own level decides where it sits in the outline and the app never flattens it, on the rule in DSG-14500.
  - 4. The app never makes a heading out of a block whose kind has no title, on the rule in DSG-8800.
  - 5. A user who turns a title back into a plain one takes it out of the outline, on the rule in DSG-23903.
  - 6. The app never renames a title to fit the outline, on the rule in DSG-23902.
  - 7. A page whose outline is closed keeps its titles' own headings, on the rule in DSG-22800.
- **Data:** the block's own title and its heading level.
- **API and events:** none.
- **UI:** the page; states: title as heading.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's title.
- **Dependencies:** DSG-23900.
- **Acceptance:**
  - [ ] Marked titles in the outline.
  - [ ] Nothing added.
  - [ ] Level kept.
  - [ ] Turning it off removes it.
  - [ ] Nothing renamed.
- **Test plan:** unit (outline built from titles), manual script (mark a title as a heading and open the outline).
- **Sources:** our design.
- **Baseline:** no rule covers a title used in the outline at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23902 A title longer than the block

- **Parent / sub-features:** child of DSG-23900, children DSG-23902.1 (the length), DSG-23902.2 (the reader), DSG-23902.3 (limits)
- **What it does:** Keeps a long title readable above a short block, and never cuts it or pushes the block out of place.
- **Rules and edge cases:**
  - 1. A long title wraps over as many lines as it needs and the app never cuts it, on the rule in DSG-23900.
  - 2. The app never shortens a title with dots, on the rule in DSG-23901.
  - 3. A reader who reads a long title still finds the block's own text under it, on the rule in DSG-23900.
  - 4. The app never lets a title cover the block below it.
  - 5. A title longer than the page's own width wraps at the page's edge, on the rule in DSG-23200.
  - 6. The app never shows a title at a smaller size to fit it.
  - 7. A page printed with a long title keeps the whole title, on the rule in DSG-20104.
- **Data:** the block's own title.
- **API and events:** none.
- **UI:** the page; states: long title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's title.
- **Dependencies:** DSG-23900.
- **Acceptance:**
  - [ ] Wraps.
  - [ ] Nothing cut.
  - [ ] No dots.
  - [ ] Nothing covered.
  - [ ] Same size.
- **Test plan:** unit (title wrapping), manual script (give a block a title of two hundred words).
- **Sources:** our design.
- **Baseline:** no rule covers a title longer than the block at commit 37105ab.
- **Arabic and RTL:** The wrap follows the page's own direction.

### DSG-23903 A block whose title the user removes

- **Parent / sub-features:** child of DSG-23900, children DSG-23903.1 (the removal), DSG-23903.2 (the reader), DSG-23903.3 (limits)
- **What it does:** Takes a title off a block when the user removes it, and never leaves a gap or a stale heading in the outline.
- **Rules and edge cases:**
  - 1. A block whose title the user removed shows nothing above it, on the rule in DSG-23900.
  - 2. The app never leaves the title in the page's outline, on the rule in DSG-23901.
  - 3. A reader who had the page open sees the title gone when they reload, on the rule in DSG-5700.
  - 4. The app never keeps the removed title in the page's own history as a heading, on the rule in DSG-4300.
  - 5. A user who adds a title again starts with an empty one.
  - 6. The app never closes the gap the title left with another block's own content.
  - 7. A page printed after the removal prints no title, on the rule in DSG-20104.
- **Data:** the block's own title.
- **API and events:** none.
- **UI:** the page; states: title removed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's title.
- **Dependencies:** DSG-23900.
- **Acceptance:**
  - [ ] Nothing above.
  - [ ] Out of the outline.
  - [ ] No gap filled.
  - [ ] New title empty.
  - [ ] Print clean.
- **Test plan:** unit (title cleared), manual script (remove a title and open the outline).
- **Sources:** our design.
- **Baseline:** no rule covers a title the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23904 What a block's own title never changes

- **Parent / sub-features:** child of DSG-23900, children DSG-23904.1 (the limits), DSG-23904.2 (the reader), DSG-23904.3 (limits)
- **What it does:** Keeps a title a name above a block, and never a change to the block's own content or to the page's own record of it.
- **Rules and edge cases:**
  - 1. A title never changes the block's own text, on the rule in DSG-9200.
  - 2. A title never changes the block's own place in the page's own order, on the rule in DSG-21101.
  - 3. A title never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A title never changes what a search inside the page finds beyond its own words, on the rule in DSG-21101.
  - 5. A title never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 6. A title never reaches another page, on the rule in DSG-9400.
  - 7. A title never changes what a guest sees of the block, on the rule in DSG-21503.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any title.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's title.
- **Dependencies:** DSG-23900.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Order untouched.
  - [ ] Count unchanged.
  - [ ] History honest.
  - [ ] Guest view unchanged.
- **Test plan:** unit (no stored change to the block's text), manual script (give a block a title and read its own text).
- **Sources:** our design.
- **Baseline:** no rule covers what a block's own title never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
