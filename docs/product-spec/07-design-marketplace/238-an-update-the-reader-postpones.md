# 07.238 Design marketplace: an update the reader postpones

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item's own version is MKT-11000, an item a publisher withdraws is MKT-9900, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-23800 An update the reader postpones

- **Parent / sub-features:** child of MKT-11000, children MKT-23800.1 (the postpone), MKT-23800.2 (the reader), MKT-23800.3 (limits)
- **What it does:** Lets a reader put an item's update off, and never installs it while they are not looking.
- **Rules and edge cases:**
  - 1. A postponed update stays uninstalled and the app never installs it on its own, on the rule in MKT-11000.
  - 2. The app never asks the reader again on every visit, on the rule in MKT-23802.
  - 3. A reader who postpones keeps the version they have and its own behaviour, on the rule in MKT-11000.
  - 4. The app never stops the item from working because an update waits.
  - 5. A reader who takes the update later gets the version the publisher shipped, on the rule in MKT-23801.
  - 6. The app never counts a postponed update as installed, on the rule in MKT-13200.
  - 7. A reader who postpones on one device postpones on all of them, on the rule in MKT-11304.
- **Data:** the reader's own update choice.
- **API and events:** none.
- **UI:** the listing; states: update waiting.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own version.
- **Dependencies:** MKT-11000.
- **Acceptance:**
  - [ ] Nothing installed.
  - [ ] Item keeps working.
  - [ ] Old version kept.
  - [ ] Later update works.
  - [ ] Not counted as installed.
- **Test plan:** unit (postpone stored), manual script (postpone an update and read the item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own version at commit 37105ab and no rule covers a postponed update.
- **Arabic and RTL:** Direction independent.

### MKT-23801 A postponed update and the item's own version

- **Parent / sub-features:** child of MKT-23800, children MKT-23801.1 (the versions), MKT-23801.2 (the reader), MKT-23801.3 (limits)
- **What it does:** Keeps a postponed update pointing at the version it was offered for, and never jumps the reader over a version they need.
- **Rules and edge cases:**
  - 1. A postponed update shows the version it would install, on the rule in MKT-11000.
  - 2. The app never installs a newer version than the one the reader postponed, on the rule in MKT-23800.
  - 3. A reader who takes the update after two versions shipped gets the newer one and the app never installs both in a row.
  - 4. The app never hides a version the item needs to work with a page, on the rule in MKT-9300.
  - 5. A reader sees what changed in the version they postponed, on the rule in MKT-207.
  - 6. The app never counts a version the reader skipped, on the rule in MKT-13200.
  - 7. A postponed update whose version was withdrawn stops waiting, on the rule in MKT-9900.
- **Data:** the reader's own update choice and the item's own versions.
- **API and events:** none.
- **UI:** the listing; states: version shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own version.
- **Dependencies:** MKT-23800.
- **Acceptance:**
  - [ ] Version shown.
  - [ ] Nothing newer installed.
  - [ ] Two versions handled.
  - [ ] Changes readable.
  - [ ] Withdrawn stops waiting.
- **Test plan:** unit (version offered), manual script (postpone an update and ship another).
- **Sources:** our design.
- **Baseline:** no rule covers a postponed update against the item's version at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23802 A postponed update the reader forgets

- **Parent / sub-features:** child of MKT-23800, children MKT-23802.1 (the forgetting), MKT-23802.2 (the reader), MKT-23802.3 (limits)
- **What it does:** Keeps a forgotten update from piling up notices, and never installs it because time passed.
- **Rules and edge cases:**
  - 1. A reader who postponed an update and forgot sees it once in their own items list, on the rule in MKT-19200.
  - 2. The app never sends a message about a postponed update, on the rule in MKT-22701.
  - 3. The app never installs a postponed update after a set time, on the rule in MKT-23800.
  - 4. A reader who opens the item sees the update waiting, on the rule in MKT-23801.
  - 5. The app never counts a forgotten update in the item's own install count, on the rule in MKT-13200.
  - 6. A publisher who withdraws the version leaves the reader's own item as it is, on the rule in MKT-9900.
  - 7. The app never hides the update from the reader's own items list.
- **Data:** the reader's own update choice.
- **API and events:** none.
- **UI:** the listing; states: update waiting a long time.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own version.
- **Dependencies:** MKT-23800.
- **Acceptance:**
  - [ ] Shown once.
  - [ ] No message.
  - [ ] Nothing installed on time.
  - [ ] Waiting on open.
  - [ ] Not counted.
- **Test plan:** unit (no time based install), manual script (postpone an update and open the items list a month later).
- **Sources:** our design.
- **Baseline:** no rule covers a postponed update the reader forgets at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23803 A postponed update the publisher withdraws

- **Parent / sub-features:** child of MKT-23800, children MKT-23803.1 (the withdrawal), MKT-23803.2 (the reader), MKT-23803.3 (limits)
- **What it does:** Stops a postponed update waiting when its own version is withdrawn, and never installs a version the publisher took back.
- **Rules and edge cases:**
  - 1. A postponed update whose version the publisher withdrew stops waiting, on the rule in MKT-9900.
  - 2. The app never installs a withdrawn version, on the rule in MKT-23800.
  - 3. A reader who opens the item sees the version they have and no update waiting, on the rule in MKT-23801.
  - 4. The app never tells the reader why the version went.
  - 5. A publisher who ships a version after the withdrawal offers it as a new update, on the rule in MKT-11000.
  - 6. The app never counts the withdrawn version as installed, on the rule in MKT-13200.
  - 7. A reader who took the withdrawn version before it went keeps it, on the rule in MKT-23800.
- **Data:** the reader's own update choice and the item's own versions.
- **API and events:** none.
- **UI:** the listing; states: version withdrawn.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own version.
- **Dependencies:** MKT-23800.
- **Acceptance:**
  - [ ] Waiting stops.
  - [ ] Nothing withdrawn installed.
  - [ ] No reason given.
  - [ ] New version offered.
  - [ ] Kept copies stay.
- **Test plan:** unit (withdrawn version), manual script (withdraw the version a reader postponed).
- **Sources:** our design.
- **Baseline:** no rule covers a postponed update whose version is withdrawn at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23804 What a postponed update never changes

- **Parent / sub-features:** child of MKT-23800, children MKT-23804.1 (the limits), MKT-23804.2 (the reader), MKT-23804.3 (limits)
- **What it does:** Keeps a postpone the reader's own choice about one item, and never a change to the item, the page it sits on, or the publisher's own record.
- **Rules and edge cases:**
  - 1. A postpone never changes the item's own price or licence line, on the rule in MKT-6000.
  - 2. A postpone never changes the version the reader has, on the rule in MKT-11000.
  - 3. A postpone never changes the blocks on a page that holds the item, on the rule in MKT-9300.
  - 4. A postpone never appears in the publisher's own record, on the rule in MKT-18702.
  - 5. A postpone never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 6. A postpone never changes what a search result shows, on the rule in MKT-19900.
  - 7. A postpone never reaches another reader, on the rule in MKT-23800.
- **Data:** the reader's own update choice.
- **API and events:** none.
- **UI:** the listing; states: any postpone.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own version.
- **Dependencies:** MKT-23800.
- **Acceptance:**
  - [ ] Price untouched.
  - [ ] Version kept.
  - [ ] Page blocks untouched.
  - [ ] Not in the publisher's record.
  - [ ] Nothing shared.
- **Test plan:** unit (no stored change to the item), manual script (postpone an update and read the item and the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a postponed update never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
