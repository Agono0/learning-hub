# 07.192 Design marketplace: an item a reader cannot install in their region

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing is held in `packages/core/src/plugin.ts` and the install call is `apps/web/src/lib/plugins.ts`. The licence line is MKT-9100.

### MKT-19200 An item a reader cannot install in their region

- **Parent / sub-features:** child of MKT-4500, children MKT-19200.1 (the region), MKT-19200.2 (the reader), MKT-19200.3 (limits)
- **What it does:** Tells a reader that a listing is not offered where they are, and never offers an install that would fail after they press it.
- **Rules and edge cases:**
  - 1. A listing its publisher limited to some regions shows a reader elsewhere one plain line naming the limit and the app never shows the install control as working.
  - 2. The install control is drawn as unavailable from the first paint and the app never lets the reader press it and then fail.
  - 3. The line names no region the publisher did not name, and the app never lists a region list longer than the publisher wrote.
  - 4. The reader's region comes from their own account and the app never guesses it from the language they read in.
  - 5. The item's page still opens and its description, screenshots and licence line stay readable.
  - 6. The app never says the item is broken or removed and never suggests a similar item.
  - 7. A reader with no region set sees the listing as available and the app never blocks them on a guess.
- **Data:** the regions a publisher limits an item to, and the reader's own region.
- **API and events:** none.
- **UI:** the item page; states: available, limited.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's limits; `apps/web/src/lib/plugins.ts` for the install call.
- **Dependencies:** MKT-4500.
- **Acceptance:**
  - [ ] Limit stated.
  - [ ] Control unavailable.
  - [ ] No invented regions.
  - [ ] Page readable.
  - [ ] No region set means open.
- **Test plan:** unit (region check), manual script (open a region limited listing from another region).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the listing's limits at commit 37105ab and no rule covers a region limit.
- **Arabic and RTL:** The line follows the reader's own direction and region names stay as written.

### MKT-19201 A reader who moves to another region

- **Parent / sub-features:** child of MKT-19200, children MKT-19201.1 (the move), MKT-19201.2 (the items), MKT-19201.3 (limits)
- **What it does:** Keeps a reader's installed items working after they move, and applies a listing's region limit only to new installs.
- **Rules and edge cases:**
  - 1. An item installed before the move keeps working after it and the app never takes it out because of the region.
  - 2. The item's page after the move says the item is installed and the app never shows it as unavailable to that reader.
  - 3. A listing the reader could not install before the move can be installed after it and the app never keeps the old refusal.
  - 4. The app never updates an item in a way that would break the rule in 1, on the rule in MKT-7400.
  - 5. A reader who moves and comes back sees the listing as it is for the region they are in now.
  - 6. The app never tells the reader their installed item is out of region, and never shows a notice about the move.
  - 7. The app never asks the reader to confirm their region on a move.
- **Data:** the reader's region and the items they have installed.
- **API and events:** none.
- **UI:** the item page and the installed list; states: installed, available, limited.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's limits; `packages/core/src/plugin-loader.ts` for an installed item.
- **Dependencies:** MKT-19200, MKT-7400.
- **Acceptance:**
  - [ ] Installed item works.
  - [ ] Shown as installed.
  - [ ] New install allowed.
  - [ ] No notice.
  - [ ] No region question.
- **Test plan:** unit (installed item under a region limit), manual script (change the account's region and reload the installed list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an installed item after a move at commit 37105ab; the item loader is `packages/core/src/plugin-loader.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19202 An item whose publisher left the region open

- **Parent / sub-features:** child of MKT-19200, children MKT-19202.1 (the publisher), MKT-19202.2 (the reader), MKT-19202.3 (limits)
- **What it does:** Treats a listing whose publisher named no region as available everywhere, and never invents a limit for it.
- **Rules and edge cases:**
  - 1. A listing with no region named is available to every reader and the app never shows a limit line for it.
  - 2. The app never reads an empty region list as a limit to no region.
  - 3. A publisher who clears a region limit makes the listing available again and the app never keeps the old refusal on a reader's page.
  - 4. The app never adds a region limit of its own to a listing.
  - 5. A listing limited to every region the publisher listed is treated as a limit and the app shows the line, on the rule in MKT-19200.
  - 6. The app never tells a reader a listing has no limit and then refuses the install.
  - 7. A publisher who narrows the limit later leaves installed readers working, on the rule in MKT-19201.
- **Data:** the regions a listing names, if any.
- **API and events:** none.
- **UI:** the item page; states: no limit, limited.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's limits.
- **Dependencies:** MKT-19200, MKT-19201.
- **Acceptance:**
  - [ ] No limit means open.
  - [ ] Empty list not a limit.
  - [ ] Cleared limit reopens.
  - [ ] No limit added.
  - [ ] No contradiction.
- **Test plan:** unit (empty region list), manual script (clear a listing's region limit and reload it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a listing with no region named at commit 37105ab; the listing record is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19203 A listing that says nothing about regions

- **Parent / sub-features:** child of MKT-19200, children MKT-19203.1 (the page), MKT-19203.2 (the reader), MKT-19203.3 (limits)
- **What it does:** Keeps the item page quiet about regions when the publisher named none, and never explains a limit that is not there.
- **Rules and edge cases:**
  - 1. A listing with no region limit shows no line about regions at all.
  - 2. The app never writes a line saying the item is available worldwide, because it cannot know that.
  - 3. The app never puts a region in the item's description or in its own search results.
  - 4. The reader's own region is never shown on the item page.
  - 5. A listing that later gains a limit shows the line from then on, on the rule in MKT-19200.
  - 6. The app never explains a region limit in the licence line, on the rule in MKT-9100.
  - 7. The app never shows a reader a region filter on a page whose listing names none.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: no region line.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing record.
- **Dependencies:** MKT-19200.
- **Acceptance:**
  - [ ] No line.
  - [ ] No worldwide claim.
  - [ ] Region not in search.
  - [ ] Reader's region hidden.
  - [ ] No filter.
- **Test plan:** unit (no region line), manual script (open a listing with no limit and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a listing that says nothing about regions at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-19204 An installed item that later leaves the reader's region

- **Parent / sub-features:** child of MKT-19200, children MKT-19204.1 (the item), MKT-19204.2 (the reader), MKT-19204.3 (limits)
- **What it does:** Keeps an installed item working when its publisher later limits it to other regions, and says nothing about the region to the reader.
- **Rules and edge cases:**
  - 1. A publisher narrows a limit after a reader installed the item and the app keeps the item working for them, on the rule in MKT-19201.
  - 2. The app never takes an installed item out because its region limit changed.
  - 3. The item's page shows the item as installed and the app never shows the limit line to a reader who already has it.
  - 4. A reader who takes the item out cannot install it again from outside the region and the app says so before they take it out, on the rule in MKT-19200.
  - 5. The app never keeps an update from the reader because of the new limit, on the rule in MKT-7400.
  - 6. The app never tells the reader which region the publisher chose.
  - 7. A publisher who removes the limit again leaves everything as it was and the app never shows a line about it.
- **Data:** the listing's limit and the reader's installed record.
- **API and events:** none.
- **UI:** the item page and the installed list; states: installed, removable.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's limits; `apps/web/src/lib/plugins.ts` for the install and removal calls.
- **Dependencies:** MKT-19200, MKT-19201.
- **Acceptance:**
  - [ ] Item keeps working.
  - [ ] No removal.
  - [ ] Limit hidden from an owner.
  - [ ] Removal warning.
  - [ ] Updates still offered.
- **Test plan:** unit (installed item under a new limit), manual script (limit a listing and reload it as a reader who has it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a limit that arrives after an install at commit 37105ab; the install call is `apps/web/src/lib/plugins.ts`.
- **Arabic and RTL:** Direction independent.
