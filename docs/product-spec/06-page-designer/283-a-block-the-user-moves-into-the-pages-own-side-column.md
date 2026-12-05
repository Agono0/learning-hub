# 06.283 Page designer: a block the user moves into the page's own side column

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user sets in two columns is DSG-22000, responsive rules and widget constraints are DSG-7700, and layout lives in `apps/web/app/globals.css`.

### DSG-28300 A block the user moves into the page's own side column

- **Parent / sub-features:** child of DSG-22000, children DSG-28300.1 (the move), DSG-28300.2 (the user), DSG-28300.3 (limits)
- **What it does:** Moves a block into the page's own side column and keeps its place in the reading order, and never changes its own text.
- **Rules and edge cases:**
  - 1. A block moved into the side column keeps its own words and settings, on the rule in DSG-22000.
  - 2. The app never changes a block's own text through a move to the side column, on the rule in DSG-28304.
  - 3. A user who moves a block sees it in the side column before saving, on the rule in DSG-28300.
  - 4. The app never loses a block on the way to the side column, on the rule in DSG-28304.
  - 5. A user who moves a block out of the side column sees it back in the main column where it was, on the rule in DSG-28300.
  - 6. The app never counts the move as a new block, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who moves a table into the side column sees it keep its own columns, on the rule in DSG-28302.
- **Data:** the block's own place on the page.
- **API and events:** none.
- **UI:** the page; states: block in the side column.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-22000.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Shown before saving.
  - [ ] Nothing lost.
  - [ ] Back where it was.
  - [ ] Table columns kept.
- **Test plan:** unit (move path), manual script (move a block into the side column and back).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's own layout at commit 37105ab and no rule covers a side column.
- **Arabic and RTL:** A side column sits on the side the page's own direction puts it, so a right to left page keeps its side column on the left.

### DSG-28301 A side column on a phone

- **Parent / sub-features:** child of DSG-28300, children DSG-28301.1 (the phone), DSG-28301.2 (the user), DSG-28301.3 (limits)
- **What it does:** Puts the side column under the main one on a phone, and never hides what the side column holds.
- **Rules and edge cases:**
  - 1. A side column sits under the main column on a phone, on the rule in DSG-7700.
  - 2. The app never hides the side column's own blocks on a phone, on the rule in DSG-28304.
  - 3. A user who reads a page on a phone sees the side column's blocks after the main ones, on the rule in DSG-28301.
  - 4. The app never reorders the side column's own blocks on a phone, on the rule in DSG-28301.
  - 5. A user who reads the same page on a wide screen sees the side column beside the main one, on the rule in DSG-28300.
  - 6. The app never counts the phone's own order as a change to the page, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who prints the page sees the side column beside the main one, on the rule in DSG-4500.
- **Data:** the page's own layout.
- **API and events:** none.
- **UI:** the page; states: phone.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-28300.
- **Acceptance:**
  - [ ] Side column under the main one.
  - [ ] Nothing hidden.
  - [ ] Order kept.
  - [ ] Beside on a wide screen.
  - [ ] Beside in print.
- **Test plan:** unit (phone path), manual script (read a page with a side column on a phone and on a wide screen).
- **Sources:** our design.
- **Baseline:** no rule covers a side column on a phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28302 A table in the side column

- **Parent / sub-features:** child of DSG-28300, children DSG-28302.1 (the narrow table), DSG-28302.2 (the user), DSG-28302.3 (limits)
- **What it does:** Keeps a table readable in the side column's own width, and never cuts a column off.
- **Rules and edge cases:**
  - 1. A table in the side column scrolls sideways rather than losing a column, on the rule in DSG-28300.
  - 2. The app never cuts a table's own column off in the side column, on the rule in DSG-28304.
  - 3. A user who moves a wide table into the side column sees a plain line that it will scroll, on the rule in DSG-28302.
  - 4. The app never shrinks a table's own text to fit the side column, on the rule in DSG-28302.
  - 5. A user who moves the table back sees it as it was, on the rule in DSG-28300.
  - 6. The app never changes the table's own row order through the move, on the rule in DSG-10300.
  - 7. A user who prints a page with a table in the side column sees the whole table, on the rule in DSG-28302.
- **Data:** the block's own place and its text.
- **API and events:** none.
- **UI:** the page; states: table in the side column.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-28300.
- **Acceptance:**
  - [ ] Scrolls, not cut.
  - [ ] Plain line.
  - [ ] Text size kept.
  - [ ] Back as before.
  - [ ] Whole table in print.
- **Test plan:** unit (table path), manual script (move a five column table into the side column).
- **Sources:** our design.
- **Baseline:** no rule covers a table in the side column at commit 37105ab.
- **Arabic and RTL:** A table in a right to left page keeps its own column order in the side column.

### DSG-28303 A side column a guest reads

- **Parent / sub-features:** child of DSG-28300, children DSG-28303.1 (the guest), DSG-28303.2 (the user), DSG-28303.3 (limits)
- **What it does:** Shows a guest the side column as the user laid it out, and never leaves it out of the guest's own reading order.
- **Rules and edge cases:**
  - 1. A guest reads the side column's blocks, on the rule in DSG-28300.
  - 2. The app never leaves the side column out of a guest's own order, on the rule in DSG-28304.
  - 3. A guest who reads a page with a side column hears it read after the main one on a phone, on the rule in DSG-28301.
  - 4. The app never shows a guest the block's own editing handles in the side column, on the rule in DSG-28303.
  - 5. A user who moves a block into the side column after sharing sees the guest get it there, on the rule in DSG-28300.
  - 6. The app never changes the side column's own width for a guest, on the rule in DSG-28303.
  - 7. A guest who reads the page with a screen reader gets the side column in the page's own order, on the rule in `packages/core/src/a11y.ts`.
- **Data:** the page's own layout.
- **API and events:** none.
- **UI:** the guest view; states: side column.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-28300.
- **Acceptance:**
  - [ ] Side column read.
  - [ ] In the guest's order.
  - [ ] No editing handles.
  - [ ] Moved block reaches the guest.
  - [ ] Screen reader order kept.
- **Test plan:** unit (guest path), manual script (share a page with a side column and read it as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a side column a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28304 What a side column never changes

- **Parent / sub-features:** child of DSG-28300, children DSG-28304.1 (the limits), DSG-28304.2 (the user), DSG-28304.3 (limits)
- **What it does:** Keeps a side column a place on the page, and never a change to a block's own text, the page's own order, or what a guest sees beyond the layout.
- **Rules and edge cases:**
  - 1. A side column never changes a block's own text or settings, on the rule in DSG-28300.
  - 2. A side column never changes the page's own reading order, on the rule in `packages/core/src/a11y.ts`.
  - 3. A side column never changes the page's own blocks or their number, on the rule in `packages/db/src/repos/canvas.ts`.
  - 4. A side column never changes the page's own history beyond one entry, on the rule in DSG-28304.
  - 5. A side column never changes what a guest can see, on the rule in DSG-28303.
  - 6. A side column never changes the page's own printed output beyond the layout, on the rule in DSG-4500.
  - 7. A side column never changes the page's own direction, on the rule in DSG-28300.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any side column.
- **Repo placement:** `apps/web/app/globals.css` for the page's own layout.
- **Dependencies:** DSG-28300.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Reading order kept.
  - [ ] Block count kept.
  - [ ] Guest reach kept.
  - [ ] Direction kept.
- **Test plan:** unit (no stored change beyond the place), manual script (move a block into the side column and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a side column never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
