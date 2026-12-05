# 06.258 Page designer: a page the user opens on a larger screen

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page opened in two windows is DSG-17500, a block's own place in the order is DSG-21101, and pages are stored through `packages/db/src/repos/canvas.ts`.

### DSG-25800 A page the user opens on a larger screen

- **Parent / sub-features:** child of DSG-17500, children DSG-25800.1 (the screen), DSG-25800.2 (the user), DSG-25800.3 (limits)
- **What it does:** Shows the same page on a larger screen with its own blocks in the same order, and never rearranges them to fill the room.
- **Rules and edge cases:**
  - 1. A page on a larger screen keeps every block's own place in the order, on the rule in DSG-21101.
  - 2. The app never moves a block to fill a wider screen, on the rule in DSG-25804.
  - 3. A user who opens a page on a larger screen sees the same blocks, on the rule in DSG-17500.
  - 4. The app never changes a block's own text through a wider screen, on the rule in DSG-9200.
  - 5. A page whose own blocks are narrow shows them narrow on a larger screen, on the rule in DSG-25800.
  - 6. The app never hides a block because the screen is wide.
  - 7. A user who goes back to the small screen finds the page as it was, on the rule in DSG-21900.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: larger screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-17500.
- **Acceptance:**
  - [ ] Same order.
  - [ ] Nothing moved to fill.
  - [ ] Same blocks.
  - [ ] Width kept.
  - [ ] Small screen as before.
- **Test plan:** unit (screen widths), manual script (open a page on a wide screen).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a larger screen.
- **Arabic and RTL:** The page keeps its own direction on any screen.

### DSG-25801 A page the user edits on the larger screen

- **Parent / sub-features:** child of DSG-25800, children DSG-25801.1 (the edit), DSG-25801.2 (the user), DSG-25801.3 (limits)
- **What it does:** Lets a user edit on the larger screen and shows the same change on the small one, and never two versions of the page.
- **Rules and edge cases:**
  - 1. An edit on the larger screen shows on the small one, on the rule in DSG-17500.
  - 2. The app never keeps two versions of one page for two screens, on the rule in DSG-25804.
  - 3. A user who edits on both screens at once keeps the later edit, on the rule in DSG-25801.
  - 4. The app never loses an edit made on the screen the user left.
  - 5. A page edited on the larger screen keeps its own count of blocks, on the rule in DSG-16104.
  - 6. The app never asks the user which screen's own copy to keep, on the rule in DSG-25801.
  - 7. A user who closes the larger screen finds the page on the small one, on the rule in DSG-25800.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: edited on the larger screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25800.
- **Acceptance:**
  - [ ] Edit shows on both.
  - [ ] One version only.
  - [ ] Later edit wins.
  - [ ] Nothing lost.
  - [ ] No question asked.
- **Test plan:** unit (two screens), manual script (edit a page on two screens).
- **Sources:** our design.
- **Baseline:** no rule covers an edit on the larger screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25802 A page a guest opens on a larger screen

- **Parent / sub-features:** child of DSG-25800, children DSG-25802.1 (the guest), DSG-25802.2 (the user), DSG-25802.3 (limits)
- **What it does:** Shows a guest the same page on any screen and never the editor's own wider layout.
- **Rules and edge cases:**
  - 1. A guest on a larger screen sees the page's own blocks, on the rule in DSG-21503.
  - 2. The app never shows a guest the editor's own side panel, on the rule in DSG-25804.
  - 3. A user who checks a guest view on a larger screen sees the same page a guest would, on the rule in DSG-21304.
  - 4. The app never changes the page's own width for a guest's screen, on the rule in DSG-25800.
  - 5. A guest who prints from a larger screen prints the page as it is, on the rule in DSG-20104.
  - 6. The app never shows a guest the block handles a wider screen leaves room for, on the rule in DSG-21503.
  - 7. A guest link that expired shows nothing on any screen, on the rule in DSG-18100.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: guest on a larger screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25800.
- **Acceptance:**
  - [ ] Blocks shown.
  - [ ] No side panel.
  - [ ] Same as a guest.
  - [ ] Width kept.
  - [ ] Handles hidden.
- **Test plan:** unit (guest path), manual script (open a guest link on a wide screen).
- **Sources:** our design.
- **Baseline:** no rule covers a page a guest opens on a larger screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25803 A larger screen the user's own page was not made for

- **Parent / sub-features:** child of DSG-25800, children DSG-25803.1 (the mismatch), DSG-25803.2 (the user), DSG-25803.3 (limits)
- **What it does:** Shows a page made for a small screen without stretching it, and never tells the user it is broken.
- **Rules and edge cases:**
  - 1. A page made for a small screen shows at its own width on a larger one, on the rule in DSG-25800.
  - 2. The app never stretches a page to fill a screen it was not made for, on the rule in DSG-25804.
  - 3. A user who sees such a page sees empty space beside it and no line about a fault.
  - 4. The app never changes a block's own text size to fit a larger screen, on the rule in DSG-9200.
  - 5. A page with a wide block and a narrow one shows both at their own widths, on the rule in DSG-21101.
  - 6. The app never counts a page that does not fill the screen as a fault, on the rule in DSG-25803.
  - 7. A user who prints such a page gets it at its own width, on the rule in DSG-20104.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: narrow page, wide screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25800.
- **Acceptance:**
  - [ ] Own width kept.
  - [ ] Nothing stretched.
  - [ ] No fault line.
  - [ ] Text size kept.
  - [ ] Print matches.
- **Test plan:** unit (width path), manual script (open a narrow page on a wide screen).
- **Sources:** our design.
- **Baseline:** no rule covers a page not made for a larger screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25804 What a larger screen never changes

- **Parent / sub-features:** child of DSG-25800, children DSG-25804.1 (the limits), DSG-25804.2 (the user), DSG-25804.3 (limits)
- **What it does:** Keeps a screen a place a page shows, and never a change to the page's own blocks, its order, or what a reader gets.
- **Rules and edge cases:**
  - 1. A larger screen never changes a block's own place in the order, on the rule in DSG-21101.
  - 2. A larger screen never changes a block's own text, on the rule in DSG-9200.
  - 3. A larger screen never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A larger screen never changes what a guest sees, on the rule in DSG-25802.
  - 5. A larger screen never changes the page's own history, on the rule in DSG-4300.
  - 6. A larger screen never changes the page's own outline, on the rule in DSG-14500.
  - 7. A larger screen never changes what a printout holds, on the rule in DSG-20104.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25800.
- **Acceptance:**
  - [ ] Order untouched.
  - [ ] Text untouched.
  - [ ] Count unchanged.
  - [ ] Guest view unchanged.
  - [ ] Print unchanged.
- **Test plan:** unit (no stored change), manual script (open one page on two screens and compare).
- **Sources:** our design.
- **Baseline:** no rule covers what a larger screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
