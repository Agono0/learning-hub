# 07.216 Design marketplace: an item that has never been updated

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item built for a later app version is MKT-11000, the version line is MKT-11003, and an item's own record is described in `packages/core/src/plugin.ts`.

### MKT-21600 An item that has never been updated

- **Parent / sub-features:** child of MKT-11000, children MKT-21600.1 (the item), MKT-21600.2 (the reader), MKT-21600.3 (limits)
- **What it does:** Shows an item with one version as a finished thing, and never as one that is behind.
- **Rules and edge cases:**
  - 1. An item with one version shows that version and the app never writes a note about it being old.
  - 2. The app never shows a reader a count of how long the item has stood still.
  - 3. The app never hides an item because it has not been updated, on the rule in MKT-19900.
  - 4. The app never shows the item's own first release as an update, on the rule in MKT-11003.
  - 5. A reader can install it as any other and the app never asks them to wait.
  - 6. The app never shows the item's own date of first publishing on its listing, on the rule in MKT-5000.
  - 7. The app never marks the item as one a publisher has left, on the rule in MKT-18901.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the item page; states: one version.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-11000.
- **Acceptance:**
  - [ ] Version shown.
  - [ ] No note about age.
  - [ ] Still found.
  - [ ] Not called an update.
  - [ ] Install allowed.
- **Test plan:** unit (single version), manual script (open an item with one version).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's versions at commit 37105ab and no rule covers an item that was never updated.
- **Arabic and RTL:** The version number stays in Latin digits inside a right to left page.

### MKT-21601 The version a first release shows

- **Parent / sub-features:** child of MKT-21600, children MKT-21601.1 (the number), MKT-21601.2 (the reader), MKT-21601.3 (limits)
- **What it does:** Shows the number a publisher gave their first release, and never renumbers it to look older.
- **Rules and edge cases:**
  - 1. A first release shows the number the publisher typed and the app never changes it, on the rule in MKT-20701.
  - 2. The app never shows a first release as version one when the publisher wrote something else.
  - 3. The app never hides a first release whose number it cannot read, on the rule in MKT-11002.
  - 4. The app never treats a name whose number looks like a version as one, on the rule in MKT-18702.
  - 5. A reader who searches the number finds the item, on the rule in MKT-19900.
  - 6. The app never compares two publishers' first releases by their numbers.
  - 7. The app never shows the number on a listing's own preview, on the rule in MKT-21303.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the item page; states: first release.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-21600.
- **Acceptance:**
  - [ ] Publisher's number.
  - [ ] Nothing invented.
  - [ ] Unreadable number shown.
  - [ ] Searchable.
  - [ ] No comparison.
- **Test plan:** unit (version text), manual script (open an item whose first release is numbered two).
- **Sources:** our design.
- **Baseline:** no rule covers the number a first release shows at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21602 A reader who waits for an update

- **Parent / sub-features:** child of MKT-21600, children MKT-21602.1 (the reader), MKT-21602.2 (the item), MKT-21602.3 (limits)
- **What it does:** Keeps a reader's own install working while they wait, and never promises them a date.
- **Rules and edge cases:**
  - 1. A reader who is waiting for an update keeps the version they have working, on the rule in MKT-19802.
  - 2. The app never shows a reader a date for an update that does not exist.
  - 3. The app never shows the reader a control to ask the publisher for one.
  - 4. The app never counts the reader's own waiting anywhere.
  - 5. A reader who installed the item sees its own version and the app never shows a newer one that is not there, on the rule in MKT-21600.
  - 6. The app never tells the publisher that a reader is waiting.
  - 7. The app never hides the item from the reader's own list while they wait, on the rule in MKT-13700.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: installed, waiting.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record; `packages/db/src/repos/` for the reader's own installs.
- **Dependencies:** MKT-21600.
- **Acceptance:**
  - [ ] Current version works.
  - [ ] No date promised.
  - [ ] Nothing asked of the publisher.
  - [ ] Not counted.
  - [ ] Item stays in the list.
- **Test plan:** unit (installed item with no update), manual script (open an installed item that has one version).
- **Sources:** our design.
- **Baseline:** no rule covers a reader waiting for an update at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21603 An item that updates for the first time

- **Parent / sub-features:** child of MKT-21600, children MKT-21603.1 (the update), MKT-21603.2 (the reader), MKT-21603.3 (limits)
- **What it does:** Sends a first update to readers who installed the first release, and never asks them to install the item again.
- **Rules and edge cases:**
  - 1. A first update reaches readers who installed the first release as any update does, on the rule in MKT-19802.
  - 2. The app never asks a reader to install the item again to get it.
  - 3. The app never counts the update as a new install, on the rule in MKT-13204.
  - 4. A reader's own settings survive the first update, on the rule in MKT-19700.
  - 5. The app never shows the reader a line about the item having changed for the first time.
  - 6. The app never keeps the first release's own page for readers who have updated, on the rule in MKT-21600.
  - 7. A changelog with one entry shows it, on the rule in MKT-20700.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the item page; states: first update.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-21600.
- **Acceptance:**
  - [ ] Reaches installed readers.
  - [ ] No reinstall.
  - [ ] Not a new install.
  - [ ] Settings kept.
  - [ ] Changelog shown.
- **Test plan:** unit (first update), manual script (install an item, then publish a second version).
- **Sources:** our design.
- **Baseline:** no rule covers a first update at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21604 What a first version never claims

- **Parent / sub-features:** child of MKT-21600, children MKT-21604.1 (the limits), MKT-21604.2 (the reader), MKT-21604.3 (limits)
- **What it does:** Keeps a first version a version, and never a promise about what comes next.
- **Rules and edge cases:**
  - 1. A first version never promises an update in its own changelog, on the rule in MKT-20704.
  - 2. A first version never changes an item's own price, on the rule in MKT-6000.
  - 3. A first version never changes an item's own licence line, on the rule in MKT-9100.
  - 4. A first version never appears as a review or in the item's own figure, on the rule in MKT-17600.
  - 5. A first version never reaches a reader who has not opened the item, on the rule in MKT-21601.
  - 6. A first version never survives a withdrawal as a separate page, on the rule in MKT-9900.
  - 7. A first version never changes what an item another item needs holds, on the rule in MKT-8200.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the item page; states: first version.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-21600.
- **Acceptance:**
  - [ ] Nothing promised.
  - [ ] Price untouched.
  - [ ] Licence untouched.
  - [ ] Not in reviews.
  - [ ] Dependents unaffected.
- **Test plan:** unit (first version has no other effect), manual script (read a first version's changelog).
- **Sources:** our design.
- **Baseline:** no rule covers what a first version never claims at commit 37105ab.
- **Arabic and RTL:** Direction independent.
