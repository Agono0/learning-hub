# 06.236 Page designer: a page whose blocks the user arranges into tabs

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page in a narrow window is DSG-12200, the block order is DSG-21101, and the page's styles are in `apps/web/app/globals.css`.

### DSG-23600 A page whose blocks the user arranges into tabs

- **Parent / sub-features:** child of DSG-21101, children DSG-23600.1 (the tabs), DSG-23600.2 (the reader), DSG-23600.3 (limits)
- **What it does:** Lets a user put blocks under named tabs on one page, and never hides a block from the page's own search.
- **Rules and edge cases:**
  - 1. A tab holds the blocks the user put under it and the app never shows them under another tab, on the rule in DSG-21101.
  - 2. The app never keeps a block in two tabs at once.
  - 3. A reader who opens the page sees the first tab and the app never opens the one they saw last, on the rule in DSG-23604.
  - 4. The app never loads the blocks of a tab the reader has not opened, on the rule in DSG-16900.
  - 5. A search inside the page finds a block in any tab, on the rule in DSG-21101.
  - 6. The app never puts the page's own header line inside a tab, on the rule in DSG-14200.
  - 7. A page printed with tabs prints every tab's own blocks one after another, on the rule in DSG-23602.
- **Data:** the page's own blocks and their tabs.
- **API and events:** none.
- **UI:** the page; states: tab open.
- **Repo placement:** `apps/web/src/components` for the tabs; `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-21101.
- **Acceptance:**
  - [ ] Blocks under their tab.
  - [ ] Nothing in two tabs.
  - [ ] First tab first.
  - [ ] Nothing loaded early.
  - [ ] Print covers all tabs.
- **Test plan:** unit (tab of a block), manual script (put blocks under two tabs and print the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components` holds the page's own layout at commit 37105ab and no rule covers tabs.
- **Arabic and RTL:** Tabs follow the page's own direction.

### DSG-23601 A tab the user renames

- **Parent / sub-features:** child of DSG-23600, children DSG-23601.1 (the name), DSG-23601.2 (the reader), DSG-23601.3 (limits)
- **What it does:** Lets a user rename a tab, and never moves its blocks or breaks a link into it.
- **Rules and edge cases:**
  - 1. A renamed tab keeps its own blocks and their order, on the rule in DSG-23600.
  - 2. The app never breaks a link a reader had into the tab, on the rule in DSG-17100.
  - 3. A tab named with a word the app uses for something else still shows as the user wrote it.
  - 4. The app never shortens a tab's own name to fit, on the rule in DSG-23603.
  - 5. A user who renames a tab twice keeps the second name.
  - 6. The app never renames a tab on its own, on the rule in DSG-23600.
  - 7. A tab whose name is empty shows the user's own fallback and the app never refuses the name.
- **Data:** the page's own tabs.
- **API and events:** none.
- **UI:** the page; states: renamed.
- **Repo placement:** `apps/web/src/components` for the tabs.
- **Dependencies:** DSG-23600.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Links kept.
  - [ ] Name as written.
  - [ ] Not shortened.
  - [ ] Second name wins.
- **Test plan:** unit (tab name stored), manual script (rename a tab and follow an old link).
- **Sources:** our design.
- **Baseline:** no rule covers a renamed tab at commit 37105ab.
- **Arabic and RTL:** The name keeps its own direction.

### DSG-23602 Tabs in a printout

- **Parent / sub-features:** child of DSG-23600, children DSG-23602.1 (the printout), DSG-23602.2 (the reader), DSG-23602.3 (limits)
- **What it does:** Prints every tab's blocks, and never prints only the tab that was open.
- **Rules and edge cases:**
  - 1. A printed page holds every tab's own blocks in order, on the rule in DSG-20104.
  - 2. The app never prints a tab's own name over its blocks in a place a reader would read as a heading, on the rule in DSG-23600.
  - 3. A tab with nothing in it prints nothing and the app never prints an empty heading.
  - 4. The app never prints the tabs' own controls, on the rule in DSG-17700.
  - 5. A page printed on another paper size keeps each tab's own blocks together, on the rule in DSG-17700.
  - 6. The app never prints a block twice when it belongs to one tab.
  - 7. A page whose tabs the user turned off prints as one page, on the rule in DSG-23604.
- **Data:** the page's own blocks and their tabs.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `apps/web/src/components` for the tabs.
- **Dependencies:** DSG-23600.
- **Acceptance:**
  - [ ] Every tab printed.
  - [ ] No controls printed.
  - [ ] Empty tab prints nothing.
  - [ ] Nothing twice.
  - [ ] Paper size free.
- **Test plan:** unit (print path), manual script (print a page with three tabs).
- **Sources:** our design.
- **Baseline:** no rule covers tabs in a printout at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23603 A tab with nothing in it

- **Parent / sub-features:** child of DSG-23600, children DSG-23603.1 (the empty tab), DSG-23603.2 (the reader), DSG-23603.3 (limits)
- **What it does:** Keeps an empty tab from leaving a reader with a blank page, and never hides the tab from the user who made it.
- **Rules and edge cases:**
  - 1. A tab with no blocks shows a plain line and the app never shows a blank page, on the rule in DSG-23600.
  - 2. The app never hides an empty tab from the user who made it.
  - 3. A reader who opens an empty tab can move to another one.
  - 4. The app never fills an empty tab with another tab's blocks.
  - 5. A tab whose last block the user moved to another tab shows the plain line, on the rule in DSG-23600.
  - 6. The app never counts an empty tab in the page's own count of blocks, on the rule in DSG-16104.
  - 7. The app never removes an empty tab on its own, on the rule in DSG-4400.
- **Data:** the page's own tabs.
- **API and events:** none.
- **UI:** the page; states: empty tab.
- **Repo placement:** `apps/web/src/components` for the tabs.
- **Dependencies:** DSG-23600.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] Tab still shown.
  - [ ] Can move away.
  - [ ] Nothing borrowed.
  - [ ] Not removed.
- **Test plan:** unit (empty tab), manual script (open a page with an empty tab).
- **Sources:** our design.
- **Baseline:** no rule covers a tab with nothing in it at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23604 What tabs never change

- **Parent / sub-features:** child of DSG-23600, children DSG-23604.1 (the limits), DSG-23604.2 (the reader), DSG-23604.3 (limits)
- **What it does:** Keeps tabs a way of laying out one page, and never a change to its blocks, its text, or what a search finds.
- **Rules and edge cases:**
  - 1. Tabs never change a block's own text, on the rule in DSG-9200.
  - 2. Tabs never change a block's own place in the page's own order, on the rule in DSG-21101.
  - 3. Tabs never change what a search inside the page finds, on the rule in DSG-21101.
  - 4. Tabs never change the page's own count of words, on the rule in DSG-16104.
  - 5. Tabs never change the page's own history beyond the change that made them, on the rule in DSG-4300.
  - 6. Tabs never change what a copy of the page holds, on the rule in DSG-21304.
  - 7. Tabs never change the page's own outline, on the rule in DSG-14500.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any tabs.
- **Repo placement:** `apps/web/src/components` for the tabs.
- **Dependencies:** DSG-23600.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Order untouched.
  - [ ] Search unchanged.
  - [ ] Count unchanged.
  - [ ] Outline unchanged.
- **Test plan:** unit (no stored change beyond the tabs), manual script (arrange blocks into tabs and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what tabs never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
