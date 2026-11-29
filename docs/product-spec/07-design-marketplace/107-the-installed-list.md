# 07.107 Design marketplace: the list of installed designs

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the designer routes. Installing is MKT-9300; saved items are MKT-9500.

### MKT-10700 The installed list

- **Parent / sub-features:** child of MKT-8500, children MKT-10700.1 (the rows), MKT-10700.2 (the order), MKT-10700.3 (limits)
- **What it does:** Shows the designs a user installed, with the facts that matter after installing.
- **Rules and edge cases:**
  - 1. Each row shows the design's name, its publisher, its licence and the pages its blocks sit on, in that order.
  - 2. Rows stand in the order the designs were installed, newest first, and the app never sorts them by name.
  - 3. A design installed twice from two listings shows as two rows, on the rule in MKT-10501.
  - 4. A row's pages line names at most three pages and says there are more in one line, and the app never lists every page.
  - 5. The app never shows a design's block count in the installed list, since the count matters before installing.
  - 6. A row for a design whose listing was withdrawn stays and shows the licence it was installed under, on the rule in MKT-9103.
  - 7. The app never counts a user's installs at the top of the list.
- **Data:** installs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-8500.
- **Acceptance:**
  - [ ] Four facts per row.
  - [ ] Newest first.
  - [ ] Two installs, two rows.
  - [ ] Three pages named at most.
  - [ ] Withdrawn design stays.
- **Test plan:** unit (rows after two installs of one design), check a withdrawn design's row.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record and no installed list exist; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The list mirrors and names follow their own direction.

### MKT-10701 Removing a design from the installed list

- **Parent / sub-features:** child of MKT-10700, children MKT-10701.1 (the removal), MKT-10701.2 (the pages), MKT-10701.3 (limits)
- **What it does:** Decides what happens to a design's blocks on pages when the design is uninstalled.
- **Rules and edge cases:**
  - 1. Uninstalling a design takes it off the list and leaves every block it placed on a page exactly where it stands.
  - 2. The app never removes a design's blocks from a page on an uninstall and never asks whether to.
  - 3. A page holding blocks from an uninstalled design shows the design's name line as it was, on the rule in MKT-10300.
  - 4. The app never marks a block as coming from a design that is no longer installed.
  - 5. A user who wants the blocks gone removes them on the page, on the rule in MKT-9302.
  - 6. Uninstalling is one press and the app asks once before it.
  - 7. The app never uninstalls a design on its own and never removes one that has not been used.
- **Data:** installs, blocks.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-10700.
- **Acceptance:**
  - [ ] Blocks stay.
  - [ ] No question about the blocks.
  - [ ] Name line stays.
  - [ ] No mark on the blocks.
  - [ ] One question for the uninstall.
- **Test plan:** unit (uninstall a design on a page), read the page afterwards.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** Direction independent.

### MKT-10702 The installed list on a phone

- **Parent / sub-features:** child of MKT-10700, children MKT-10702.1 (the rows), MKT-10702.2 (the pages line), MKT-10702.3 (limits)
- **What it does:** Keeps a phone's installed list readable where a row holds four facts.
- **Rules and edge cases:**
  - 1. A row draws its name and publisher on one line and its licence and pages on the next, and the app never wraps a row to a third line.
  - 2. A row is at least the size of a fingertip and opens the design's listing in one press where the listing still stands.
  - 3. The app never hides the licence on a narrow screen, since it is what the user installed under.
  - 4. A pages line cut with a mark opens the first page it names in one press.
  - 5. The app never puts the installed list behind a menu and never opens it in a sheet over the marketplace.
  - 6. At the largest text setting a row takes three lines and the app never drops a fact.
  - 7. The list scrolls as one column and never puts rows side by side.
- **Data:** installs.
- **API and events:** none.
- **UI:** the installed list on a phone.
- **Repo placement:** install path.
- **Dependencies:** MKT-10700.
- **Acceptance:**
  - [ ] Two lines per row.
  - [ ] One press opens the listing.
  - [ ] Licence never hidden.
  - [ ] Pages line opens a page.
  - [ ] Three lines at the largest setting.
- **Test plan:** device check on a phone at two text settings.
- **Sources:** our design.
- **Baseline:** `[ ]` no installed list exists.
- **Arabic and RTL:** Rows mirror and the pages line reads right to left.

### MKT-10703 A design installed and never used

- **Parent / sub-features:** child of MKT-10700, children MKT-10703.1 (the row), MKT-10703.2 (the app's part), MKT-10703.3 (limits)
- **What it does:** Keeps an unused install visible without the app nagging about it.
- **Rules and edge cases:**
  - 1. A design installed and never placed on a page shows a row with no pages named and no mark for being unused.
  - 2. The app never asks a user to try a design they installed and never offers a page to put it on.
  - 3. The app never removes an unused design on a timer and keeps no rule that does.
  - 4. The app never counts how long a design has sat unused.
  - 5. A design installed and used on a page later shows its pages line at once.
  - 6. The app never marks an unused install as new and never shows one at the top.
  - 7. The app never tells a publisher that their design was installed and not used.
- **Data:** installs.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-10700.
- **Acceptance:**
  - [ ] Row shows no pages.
  - [ ] No mark for unused.
  - [ ] No prompt to try it.
  - [ ] Nothing removed on a timer.
  - [ ] Pages line appears when used.
- **Test plan:** unit (install without placing blocks, then place one).
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** Direction independent.

### MKT-10704 What the installed list does not do

- **Parent / sub-features:** child of MKT-10700, children MKT-10704.1 (no updates), MKT-10704.2 (no sharing), MKT-10704.3 (limits)
- **What it does:** Keeps the installed list a record of what a user has, not a place to manage versions or share designs.
- **Rules and edge cases:**
  - 1. The list offers no update control and never shows a version, on the rule in MKT-10101.
  - 2. The app never re-installs a design to bring a newer one and never replaces a page's blocks.
  - 3. The list offers no sharing of a design with another person, since a design is not a page.
  - 4. The list shows no design the user did not install and never suggests one.
  - 5. The app never lets a user publish an installed design as their own, on the rule in MKT-9101.
  - 6. No copy calls the list a library or a collection.
  - 7. The help states in one sentence that the installed list shows the designs a person installed and the pages they sit on.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10700.
- **Acceptance:**
  - [ ] No updates or versions.
  - [ ] No re-install.
  - [ ] No sharing.
  - [ ] No suggestions.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no update path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no installed list exists.
- **Arabic and RTL:** The sentence is translated.
