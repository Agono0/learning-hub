# 07.150 Design marketplace: the item page open in two tabs

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item page's installed state is MKT-8100 and installing twice is MKT-13100. Items are read through `packages/db/src/repos/online.ts`.

### MKT-15000 The item page open in two tabs

- **Parent / sub-features:** child of MKT-8100, children MKT-15000.1 (the two tabs), MKT-15000.2 (the button), MKT-15000.3 (limits)
- **What it does:** Keeps both tabs right when the reader installs the item in one of them.
- **Rules and edge cases:**
  - 1. Installing in one tab shows the installed state in the other and the app never leaves it showing install.
  - 2. The app never installs the item twice from two tabs, on the rule in MKT-13100.
  - 3. The app never shows the item as not installed in a tab that was opened before the install.
  - 4. The app never asks the reader which tab to keep.
  - 5. A second install tapped in the other tab before the first finishes lands once and the app says in one line that it is installed.
  - 6. The app keeps each tab's own place on the page through the change.
  - 7. The app never counts two installs for one item and one reader, on the rule in MKT-13201.
- **Data:** item_installs read per reader and item.
- **API and events:** POST `/api/marketplace/items/:id/install`; the second call is a no-op.
- **UI:** the item page; states: install, installing, installed.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-8100, MKT-13100, MKT-13201.
- **Acceptance:**
  - [ ] Both tabs show installed.
  - [ ] Installed once.
  - [ ] One line when tapped twice.
  - [ ] Tab places kept.
  - [ ] Counted once.
- **Test plan:** unit (second install is a no-op), manual script (open two tabs, install in one).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries no install state at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15001 An item withdrawn while two tabs show it

- **Parent / sub-features:** child of MKT-15000, children MKT-15001.1 (the withdrawal), MKT-15001.2 (the tabs), MKT-15001.3 (limits)
- **What it does:** Keeps a reader from installing an item that its publisher withdrew while the page was open.
- **Rules and edge cases:**
  - 1. An item withdrawn while a tab shows it cannot be installed and the app never installs it, on the rule in MKT-9900.
  - 2. The app shows the page with the item's name and one line that it is no longer available, on the rule in MKT-5800.
  - 3. The app never removes the page from the reader's history or their saved list, on the rule in MKT-9500.
  - 4. An install already running when the item is withdrawn finishes and the app never takes the item off the page it landed on.
  - 5. The app never shows a different item in the withdrawn item's place.
  - 6. The app never tells the reader who withdrew the item.
  - 7. The app never counts a refused install, on the rule in MKT-13201.
- **Data:** items.status read before an install.
- **API and events:** the install endpoint refuses a withdrawn item.
- **UI:** the item page; states: available, withdrawn.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15000, MKT-9900, MKT-5800.
- **Acceptance:**
  - [ ] Install refused.
  - [ ] One line shown.
  - [ ] Saved row kept.
  - [ ] Running install finishes.
  - [ ] Not counted.
- **Test plan:** unit (withdrawn item), manual script (open an item, withdraw it, tap install).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a withdrawal during an open page at commit 37105ab.
- **Arabic and RTL:** The line is translated and follows the page's direction.

### MKT-15002 The item page in a tab left open for days

- **Parent / sub-features:** child of MKT-15000, children MKT-15002.1 (the stale page), MKT-15002.2 (the facts), MKT-15002.3 (limits)
- **What it does:** Keeps a long-open tab from showing facts that have changed since it loaded.
- **Rules and edge cases:**
  - 1. A tab left open for days shows the item's current name, category and install state when the reader returns and the app never keeps the old ones.
  - 2. The app never shows an old install count as current.
  - 3. The app never installs an item from a page that is out of date without reading the item again first.
  - 4. The app keeps the reader's scroll place when the page refreshes and the app never sends them to the top.
  - 5. The app never shows a line about the page being old.
  - 6. The app never keeps a stale page's install button live after the item was withdrawn, on the rule in MKT-15001.
  - 7. The app never counts a return to an old tab as a new visit.
- **Data:** none beyond items and item_installs.
- **API and events:** the page reads the item when the tab becomes visible again.
- **UI:** the item page; states: fresh, refreshed.
- **Repo placement:** core marketplace module, web item page (path unknown at 37105ab).
- **Dependencies:** MKT-15000, MKT-15001, MKT-13201.
- **Acceptance:**
  - [ ] Current facts shown.
  - [ ] Install state current.
  - [ ] Scroll place kept.
  - [ ] No line shown.
  - [ ] Not counted as a visit.
- **Test plan:** unit (stale page read), manual script (open an item, change it, return to the tab).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a stale item page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15003 Two tabs with two different readers

- **Parent / sub-features:** child of MKT-15000, children MKT-15003.1 (the accounts), MKT-15003.2 (the installs), MKT-15003.3 (limits)
- **What it does:** Keeps one device's two accounts apart when both show the same item.
- **Rules and edge cases:**
  - 1. Two tabs signed in as two readers keep their own install state and the app never shows one reader's install to the other.
  - 2. An install by one account is never counted for the other, on the rule in MKT-13201.
  - 3. The app never installs an item for the second account because the first did.
  - 4. The app never shows the first reader's saved list to the second, on the rule in MKT-9500.
  - 5. The app never keeps a page's install button in the first account's state after the second signs in.
  - 6. The app never shows a line about another account.
  - 7. The app never merges the two accounts' saved items.
- **Data:** item_installs keyed by reader.
- **API and events:** the install endpoint uses the signed-in reader.
- **UI:** the item page; states: reader one, reader two.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15000, MKT-8500, MKT-9500.
- **Acceptance:**
  - [ ] Install state per reader.
  - [ ] Counts per reader.
  - [ ] No install for the other account.
  - [ ] Saved lists separate.
  - [ ] No line shown.
- **Test plan:** unit (two readers), manual script (sign in as two readers in two tabs).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two readers on one device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15004 What two tabs never do

- **Parent / sub-features:** child of MKT-15000, children MKT-15004.1 (no double count), MKT-15004.2 (no report), MKT-15004.3 (limits)
- **What it does:** Keeps two tabs from doubling an install count or telling a publisher anything about the reader's tabs.
- **Rules and edge cases:**
  - 1. Two tabs never count as two readers and never add two to an item's install count, on the rule in MKT-13201.
  - 2. The app never counts a tab opening as a visit to the item.
  - 3. The app never reports how many tabs a reader has open.
  - 4. The app never tells a publisher which of their items a reader opened twice.
  - 5. The app never installs an item because two tabs both asked, on the rule in MKT-15000.
  - 6. The app never shows a line suggesting the reader open the item again elsewhere.
  - 7. The help states in one sentence that an item installs once per reader.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15000, MKT-13201.
- **Acceptance:**
  - [ ] Counted once.
  - [ ] No visit counted.
  - [ ] Nothing reported.
  - [ ] Publisher not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (install from two tabs, read the count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what two tabs may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
