# 07.160 Design marketplace: the install count when someone removes an item

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. How many people installed an item is MKT-13200 and taking a design off the device is MKT-11100. Installs are read through `packages/db/src/repos/online.ts`.

### MKT-16000 The install count when someone removes an item

- **Parent / sub-features:** child of MKT-13200, children MKT-16000.1 (the count), MKT-16000.2 (the reader), MKT-16000.3 (limits)
- **What it does:** Keeps an item's install count honest when a reader takes the item off their device.
- **Rules and edge cases:**
  - 1. Taking an item off the device lowers the count by one and the app never leaves it at the old number.
  - 2. The app never lowers the count below zero.
  - 3. The app never lowers the count for a reader who only removed it from a page, on the rule in MKT-15501.
  - 4. The app shows the reader the new count when they open the item again and the app never shows the old one.
  - 5. The app never tells the publisher that one person removed the item.
  - 6. The app never counts a removal twice when it happens on two devices, on the rule in MKT-13000.
  - 7. The app never shows a line about the count changing.
- **Data:** item_installs rows removed with the item.
- **API and events:** DELETE `/api/marketplace/items/:id/install`.
- **UI:** the item page; states: installed, removed.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13200, MKT-11100, MKT-15501.
- **Acceptance:**
  - [ ] Count drops by one.
  - [ ] Never below zero.
  - [ ] Page removal not counted.
  - [ ] New count shown.
  - [ ] Publisher not told.
- **Test plan:** unit (remove an install), manual script (install, then remove, and read the count).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds install rows at commit 37105ab and no rule covers a removal's effect on the count.
- **Arabic and RTL:** Direction independent.

### MKT-16001 A count that drops while a publisher reads it

- **Parent / sub-features:** child of MKT-16000, children MKT-16001.1 (the publisher), MKT-16001.2 (the page), MKT-16001.3 (limits)
- **What it does:** Keeps a publisher's own view of a count from showing an older number after a removal.
- **Rules and edge cases:**
  - 1. A count that drops while a publisher reads it shows the new number on their next load and the app never animates the change.
  - 2. The app keeps the publisher's place on their page and the app never reorders their items for a count.
  - 3. The app never shows a publisher who removed an item.
  - 4. The app never shows a line about a count going down.
  - 5. The app keeps the publisher's other items' counts unchanged.
  - 6. The app never counts a drop as a lost reader in the publisher's own numbers, on the rule in MKT-4700.
  - 7. The app never keeps a history of an item's counts.
- **Data:** none stored.
- **API and events:** the publisher's item read returns the current count.
- **UI:** the publisher's own list; states: count before, count after.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16000, MKT-4700, MKT-13600.
- **Acceptance:**
  - [ ] New count on next load.
  - [ ] Place kept.
  - [ ] No person named.
  - [ ] No line shown.
  - [ ] No history kept.
- **Test plan:** unit (count drop), manual script (remove an item while the publisher has their list open).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a count drop during a read at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16002 A removal on one device and an install on another

- **Parent / sub-features:** child of MKT-16000, children MKT-16002.1 (the two devices), MKT-16002.2 (the count), MKT-16002.3 (limits)
- **What it does:** Keeps one reader's count right when they remove an item on one device and install it on another.
- **Rules and edge cases:**
  - 1. A removal on one device and an install on another leave the count as it was and the app never adds or subtracts two.
  - 2. The app counts a reader once however many devices hold the item, on the rule in MKT-13000.
  - 3. The app keeps the item installed on the device that has it and the app never removes it there.
  - 4. The app never shows one device's state on the other after a reload.
  - 5. The app never shows a line about two devices.
  - 6. The app never counts a device as a reader.
  - 7. The app keeps the reader's saved item and their note, on the rule in MKT-9500.
- **Data:** item_installs keyed by reader.
- **API and events:** the install and removal endpoints use the reader.
- **UI:** the item page on two devices; states: removed here, installed there.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16000, MKT-13000, MKT-9500.
- **Acceptance:**
  - [ ] Count unchanged.
  - [ ] Counted once per reader.
  - [ ] Other device keeps it.
  - [ ] No line shown.
  - [ ] Saved item kept.
- **Test plan:** unit (two devices), manual script (remove on one device, install on the other).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removal and an install on two devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16003 A removal while the item is being updated

- **Parent / sub-features:** child of MKT-16000, children MKT-16003.1 (the update), MKT-16003.2 (the removal), MKT-16003.3 (limits)
- **What it does:** Ends a removal cleanly when the item's update is arriving at the same moment.
- **Rules and edge cases:**
  - 1. A removal during an update removes the item and the app never leaves half of the new version on the device.
  - 2. The app never writes the update over an item the reader removed.
  - 3. The app keeps the count right and the app never adds one for the update, on the rule in MKT-16000.
  - 4. The app never shows a line about a removal during an update.
  - 5. The app keeps the reader's pages whole and the app never breaks a block that used the item, on the rule in MKT-11100.
  - 6. The app never reinstalls the item on its own.
  - 7. The app keeps the reader's saved item and their note, on the rule in MKT-9500.
- **Data:** item files removed after the update stops.
- **API and events:** the removal cancels a running update.
- **UI:** the item page; states: updating, removed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16000, MKT-7400, MKT-11100.
- **Acceptance:**
  - [ ] Item removed whole.
  - [ ] Update not written.
  - [ ] Count right.
  - [ ] Pages kept.
  - [ ] No reinstall.
- **Test plan:** unit (removal during an update), manual script (remove an item while it updates).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removal during an update at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16004 What a removal never does

- **Parent / sub-features:** child of MKT-16000, children MKT-16004.1 (no page change), MKT-16004.2 (no report), MKT-16004.3 (limits)
- **What it does:** Keeps a removal from editing a page, telling a publisher or lowering a count twice.
- **Rules and edge cases:**
  - 1. A removal never removes the item's blocks from a page and the app never edits a page for a removal, on the rule in MKT-11100.
  - 2. The app never removes a saved item or a note for a removal, on the rule in MKT-9500.
  - 3. The app never tells a publisher which reader removed their item.
  - 4. The app never reports removals and never counts how many people remove an item.
  - 5. The app never lowers a count twice for one reader, on the rule in MKT-13000.
  - 6. The app never shows a line asking the reader why they removed it.
  - 7. The help states in one sentence that removing an item takes it off the device and leaves its blocks on pages.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16000, MKT-11100, MKT-9500.
- **Acceptance:**
  - [ ] Pages untouched.
  - [ ] Saved item kept.
  - [ ] Publisher not told.
  - [ ] Counted once.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (remove an item and open a page that used it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a removal may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
