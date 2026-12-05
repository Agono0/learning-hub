# 07.237 Design marketplace: an item whose publisher marks it as no longer maintained

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a publisher withdraws is MKT-9900, an item's own version is MKT-11000, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-23700 An item whose publisher marks it as no longer maintained

- **Parent / sub-features:** child of MKT-11000, children MKT-23700.1 (the mark), MKT-23700.2 (the reader), MKT-23700.3 (limits)
- **What it does:** Shows a reader that an item will not get more updates, and never hides it from the marketplace.
- **Rules and edge cases:**
  - 1. A mark of no longer maintained shows on the listing above its own reviews, on the rule in MKT-11000.
  - 2. The app never removes the item from search or from a category, on the rule in MKT-19900.
  - 3. A reader who installs it sees the mark before the install control, on the rule in MKT-9300.
  - 4. The app never words the mark as a warning about the item's own safety.
  - 5. The app never counts the mark as a withdrawal, on the rule in MKT-9900.
  - 6. A reader who already installed the item sees the mark on the listing, on the rule in MKT-23702.
  - 7. The app never shows the mark on a publisher's other items.
- **Data:** the listing's own mark.
- **API and events:** none.
- **UI:** the listing; states: marked, not marked.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's mark.
- **Dependencies:** MKT-11000.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Still in search.
  - [ ] Before the install control.
  - [ ] Not a withdrawal.
  - [ ] Other items untouched.
- **Test plan:** unit (mark stored), manual script (mark an item and read the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own version at commit 37105ab and no rule covers a mark of no longer maintained.
- **Arabic and RTL:** The mark follows the page's own direction.

### MKT-23701 An item no longer maintained that still installs

- **Parent / sub-features:** child of MKT-23700, children MKT-23701.1 (the install), MKT-23701.2 (the reader), MKT-23701.3 (limits)
- **What it does:** Lets a reader install an item the publisher no longer maintains, and never stops them at the last step.
- **Rules and edge cases:**
  - 1. An item marked as no longer maintained installs like any other, on the rule in MKT-23700.
  - 2. The app never asks the reader to confirm because of the mark.
  - 3. The app never stops the install on a page that holds blocks, on the rule in MKT-9300.
  - 4. A reader who installs it sees it in their own items with the mark, on the rule in MKT-19200.
  - 5. The app never installs a version other than the last one the publisher shipped, on the rule in MKT-11000.
  - 6. The app never tells the reader the item will stop working.
  - 7. A reader who installs it can still remove it, on the rule in MKT-16300.
- **Data:** the listing's own mark and its own version.
- **API and events:** none.
- **UI:** the listing; states: installing a marked item.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's mark.
- **Dependencies:** MKT-23700.
- **Acceptance:**
  - [ ] Installs.
  - [ ] No extra confirm.
  - [ ] Last version.
  - [ ] Shown with the mark.
  - [ ] Can be removed.
- **Test plan:** unit (install path), manual script (install an item marked as no longer maintained).
- **Sources:** our design.
- **Baseline:** no rule covers an item no longer maintained that still installs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23702 A page that holds an item no longer maintained

- **Parent / sub-features:** child of MKT-23700, children MKT-23702.1 (the page), MKT-23702.2 (the reader), MKT-23702.3 (limits)
- **What it does:** Keeps an installed item working on a page after its publisher stops maintaining it, and never takes it out of the page.
- **Rules and edge cases:**
  - 1. An item marked as no longer maintained keeps working on a page that holds it, on the rule in MKT-9300.
  - 2. The app never removes the item from the page because of the mark.
  - 3. A reader who opens the page sees the item as it was, on the rule in MKT-23704.
  - 4. The app never shows the mark inside the page's own blocks, on the rule in MKT-23700.
  - 5. A page that holds two marked items keeps both.
  - 6. The app never stops the page from being shared because of the mark, on the rule in MKT-20102.
  - 7. A publisher who removes the item ends it on the page, on the rule in MKT-9900.
- **Data:** the listing's own mark and the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: with a marked item.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's mark.
- **Dependencies:** MKT-23700.
- **Acceptance:**
  - [ ] Item keeps working.
  - [ ] Nothing removed.
  - [ ] Mark not in the page.
  - [ ] Sharing works.
  - [ ] Removal ends it.
- **Test plan:** unit (page with a marked item), manual script (open a page holding a marked item).
- **Sources:** our design.
- **Baseline:** no rule covers a page holding an item no longer maintained at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23703 A publisher who starts maintaining it again

- **Parent / sub-features:** child of MKT-23700, children MKT-23703.1 (the return), MKT-23703.2 (the reader), MKT-23703.3 (limits)
- **What it does:** Takes the mark off when a publisher ships a new version after a pause, and never leaves it on a maintained item.
- **Rules and edge cases:**
  - 1. A publisher who ships a new version after the mark clears it, on the rule in MKT-11000.
  - 2. The app never keeps the mark on an item with a version newer than the one marked, on the rule in MKT-23700.
  - 3. A reader who follows the listing hears about the new version, on the rule in MKT-22701.
  - 4. The app never counts the return as a new listing, on the rule in MKT-23700.
  - 5. A reader who installed it while marked gets the new version when they update, on the rule in MKT-23800.
  - 6. The app never tells a reader the mark was cleared.
  - 7. A publisher who marks it again shows the mark at once, on the rule in MKT-23700.
- **Data:** the listing's own mark and its own version.
- **API and events:** none.
- **UI:** the listing; states: mark cleared.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's mark.
- **Dependencies:** MKT-23700.
- **Acceptance:**
  - [ ] Mark cleared.
  - [ ] New version shown.
  - [ ] Follower told.
  - [ ] Not a new listing.
  - [ ] Update reaches installers.
- **Test plan:** unit (mark cleared by a version), manual script (ship a version on a marked item).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who resumes work on a marked item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23704 What a mark of no longer maintained never changes

- **Parent / sub-features:** child of MKT-23700, children MKT-23704.1 (the limits), MKT-23704.2 (the reader), MKT-23704.3 (limits)
- **What it does:** Keeps a mark a fact about the item's own future updates, and never a change to its price, its licence, or a page that holds it.
- **Rules and edge cases:**
  - 1. A mark never changes the item's own price, on the rule in MKT-6000.
  - 2. A mark never changes the licence line, on the rule in MKT-9100.
  - 3. A mark never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 4. A mark never changes the item's own install count, on the rule in MKT-13200.
  - 5. A mark never appears in a review or in the item's own figure.
  - 6. A mark never reaches a reader who has not opened the listing, on the rule in MKT-23700.
  - 7. A mark never changes what a search result shows beyond its own line, on the rule in MKT-19900.
- **Data:** the listing's own mark.
- **API and events:** none.
- **UI:** the listing; states: any mark.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's mark.
- **Dependencies:** MKT-23700.
- **Acceptance:**
  - [ ] Price untouched.
  - [ ] Licence untouched.
  - [ ] Reviews untouched.
  - [ ] Counts untouched.
  - [ ] Search shows only the line.
- **Test plan:** unit (mark has no other effect), manual script (mark an item and read its other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a mark of no longer maintained never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
