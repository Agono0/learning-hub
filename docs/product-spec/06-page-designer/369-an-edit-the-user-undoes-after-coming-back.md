# 06.369 Page designer: an edit the user undoes after coming back

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose earlier version the user keeps is DSG-35300, a block pasted from another document is DSG-34700, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-36900 An edit the user undoes after coming back

- **Parent / sub-features:** child of DSG-35300, children DSG-36900.1 (the undo), DSG-36900.2 (the user), DSG-36900.3 (limits)
- **What it does:** Undoes the user's own last edit after they leave the page and come back, and never undoes someone else's work.
- **Rules and edge cases:**
  - 1. A user undoes their own last edit after coming back, on the rule in DSG-35300.
  - 2. The app never undoes another editor's own work, on the rule in DSG-36904.
  - 3. A user who comes back sees what would be undone in plain words, on the rule in DSG-36900.
  - 4. The app never changes the page's own words for the undo, on the rule in DSG-36900.
  - 5. A reader who looks after the undo sees the page as it was, on the rule in DSG-36902.
  - 6. The app never counts the undo as a new version, on the rule in DSG-36904.
  - 7. A user who undoes twice sees the two edits go in order, on the rule in DSG-36901.
- **Data:** the page's own edit history.
- **API and events:** none.
- **UI:** the page; states: undo offered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35300.
- **Acceptance:**
  - [ ] Undo works after a return.
  - [ ] Nobody else's work undone.
  - [ ] What goes shown.
  - [ ] Page as it was.
  - [ ] Two undos in order.
- **Test plan:** unit (undo path), manual script (edit, close the tab, come back, undo).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers undoing an edit after coming back.
- **Arabic and RTL:** The undo control sits on the user's own side of the page.

### DSG-36901 An undo the user asks for a day later

- **Parent / sub-features:** child of DSG-36900, children DSG-36901.1 (the day), DSG-36901.2 (the user), DSG-36901.3 (limits)
- **What it does:** Says plainly that an old edit cannot be undone by the undo control, and never undoes an edit that other changes sit on top of.
- **Rules and edge cases:**
  - 1. An edit a day old cannot be undone by the undo control, and says so, on the rule in DSG-35300.
  - 2. The app never undoes an edit that later changes sit on, on the rule in DSG-36904.
  - 3. A user who asks sees the older version offered instead, on the rule in DSG-36901.
  - 4. The app never changes the page's own words for the older version, on the rule in DSG-36901.
  - 5. A user who takes the older version sees the page as it was, on the rule in DSG-36900.
  - 6. The app never counts the older version as an undo, on the rule in DSG-36904.
  - 7. A user who looks sees the later changes named before taking it, on the rule in DSG-36901.
- **Data:** the page's own edit history.
- **API and events:** none.
- **UI:** the page; states: undo too old.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing older undone.
  - [ ] Version offered.
  - [ ] Later changes named.
  - [ ] Version works.
- **Test plan:** unit (old undo path), manual script (edit, wait a day, try the undo).
- **Sources:** our design.
- **Baseline:** no rule covers an undo asked for a day later at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-36902 An undo of a pasted block

- **Parent / sub-features:** child of DSG-36900, children DSG-36902.1 (the paste), DSG-36902.2 (the user), DSG-36902.3 (limits)
- **What it does:** Takes a pasted block back out in one undo, and never leaves half of it behind.
- **Rules and edge cases:**
  - 1. A pasted block comes out in one undo, on the rule in DSG-34700.
  - 2. The app never leaves half a pasted block behind, on the rule in DSG-36904.
  - 3. A user who undoes sees the block named in plain words, on the rule in DSG-36902.
  - 4. The app never changes the words the user typed after the paste, on the rule in DSG-36902.
  - 5. A reader who looks sees the page without the pasted block, on the rule in DSG-36900.
  - 6. The app never counts the undo as a deleted page, on the rule in DSG-36904.
  - 7. A user who pastes again sees a fresh block, on the rule in DSG-36902.
- **Data:** the page's own edit history.
- **API and events:** none.
- **UI:** the page; states: paste undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36900.
- **Acceptance:**
  - [ ] One undo.
  - [ ] Nothing half left.
  - [ ] Block named.
  - [ ] Later typing kept.
  - [ ] Pasting again works.
- **Test plan:** unit (paste path), manual script (paste a block, type, undo once).
- **Sources:** our design.
- **Baseline:** no rule covers an undo of a pasted block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-36903 An undo two editors reach for at once

- **Parent / sub-features:** child of DSG-36900, children DSG-36903.1 (the race), DSG-36903.2 (the user), DSG-36903.3 (limits)
- **What it does:** Applies each editor's own undo to their own edit, and never lets one editor's undo take the other's work.
- **Rules and edge cases:**
  - 1. Each editor's undo applies to their own edit, on the rule in DSG-35300.
  - 2. The app never lets one editor's undo take another's work, on the rule in DSG-36904.
  - 3. A user who undoes sees whose edit went in plain words, on the rule in DSG-36903.
  - 4. The app never changes the other editor's own words for the undo, on the rule in DSG-36903.
  - 5. A user who looks sees the page without their own edit only, on the rule in DSG-36900.
  - 6. The app never counts the other edit as undone, on the rule in DSG-36904.
  - 7. A user who undoes again sees the next of their own edits go, on the rule in DSG-36903.
- **Data:** the page's own edit history.
- **API and events:** none.
- **UI:** the page; states: two undos.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36900.
- **Acceptance:**
  - [ ] Own edit only.
  - [ ] Other work kept.
  - [ ] Whose edit named.
  - [ ] Other words kept.
  - [ ] Next undo right.
- **Test plan:** unit (race path), manual script (two editors undo at the same moment).
- **Sources:** our design.
- **Baseline:** no rule covers two editors undoing at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-36904 What an undo never changes

- **Parent / sub-features:** child of DSG-36900, children DSG-36904.1 (the limits), DSG-36904.2 (the user), DSG-36904.3 (limits)
- **What it does:** Keeps an undo a return to the page's own earlier words, and never a change to another editor's work or the page's sharing.
- **Rules and edge cases:**
  - 1. An undo never changes another editor's own work, on the rule in DSG-36904.
  - 2. An undo never changes who can open the page, on the rule in DSG-36904.
  - 3. An undo never changes the page's own name, on the rule in DSG-36904.
  - 4. An undo never changes the page's own tokens, on the rule in DSG-28200.
  - 5. An undo never changes the page's own kept versions, on the rule in DSG-35300.
  - 6. An undo never changes a reader's own search results beyond the undone words, on the rule in DSG-36904.
  - 7. An undo never changes another page's own words, on the rule in DSG-36904.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any undo.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36900.
- **Acceptance:**
  - [ ] Other work kept.
  - [ ] Access kept.
  - [ ] Name kept.
  - [ ] Versions kept.
  - [ ] Other pages kept.
- **Test plan:** unit (no stored change), manual script (undo an edit and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what an undo never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
