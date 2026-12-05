# 07.208 Design marketplace: an item with a co-publisher

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher account's own record is MKT-4700, a publisher who closes their account is MKT-18901, and an item's own record is described in `packages/core/src/plugin.ts`.

### MKT-20800 An item with a co-publisher

- **Parent / sub-features:** child of MKT-4700, children MKT-20800.1 (the item), MKT-20800.2 (the reader), MKT-20800.3 (limits)
- **What it does:** Lets two publisher accounts stand behind one item, and never lets either one act without the other knowing.
- **Rules and edge cases:**
  - 1. An item can name a second publisher account and the app never shows the second as the item's owner, on the rule in MKT-20802.
  - 2. The app never lets a co-publisher withdraw the item alone, on the rule in MKT-9900.
  - 3. A co-publisher can publish an update and the app never asks the owner for a second press.
  - 4. The app never shows a reader a list of who did what on the item.
  - 5. The app never counts a co-publisher as a reader of the item.
  - 6. A co-publisher's own account closing leaves the item with its owner, on the rule in MKT-20801.
  - 7. The app never moves the item's own reviews to the co-publisher's page, on the rule in MKT-17600.
- **Data:** the item's own record with its publishers.
- **API and events:** none.
- **UI:** the item page; states: one publisher, two.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] Owner kept.
  - [ ] Withdrawal needs the owner.
  - [ ] Updates by either.
  - [ ] No credit list.
  - [ ] Reviews stay.
- **Test plan:** unit (two publishers), manual script (open an item with a co-publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's record at commit 37105ab and no rule covers a second publisher.
- **Arabic and RTL:** Both account names keep their own direction.

### MKT-20801 A co-publisher who leaves

- **Parent / sub-features:** child of MKT-20800, children MKT-20801.1 (the leaving), MKT-20801.2 (the item), MKT-20801.3 (limits)
- **What it does:** Takes a co-publisher off an item without changing the item, and never leaves the item with no one behind it.
- **Rules and edge cases:**
  - 1. A co-publisher who leaves is taken off the item and the app never removes the item itself, on the rule in MKT-20800.
  - 2. The item keeps its own name, its own versions, and its own reviews.
  - 3. The app never shows a reader that a co-publisher left.
  - 4. The app never leaves an item with no publisher and refuses the change that would, on the rule in MKT-18901.
  - 5. The app never counts the change as a new version, on the rule in MKT-11000.
  - 6. A reader who installed the item keeps it and the app never takes it back, on the rule in MKT-18200.
  - 7. The app never shows the leaving account's own name anywhere on the item after the change.
- **Data:** the item's own record with its publishers.
- **API and events:** none.
- **UI:** the item page; states: two publishers, one.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-20800.
- **Acceptance:**
  - [ ] Item kept.
  - [ ] Nothing told.
  - [ ] Never no publisher.
  - [ ] Not a new version.
  - [ ] Installs kept.
- **Test plan:** unit (co-publisher removed), manual script (remove a co-publisher and open the item).
- **Sources:** our design.
- **Baseline:** no rule covers a co-publisher leaving at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20802 The name a co-published item shows

- **Parent / sub-features:** child of MKT-20800, children MKT-20802.1 (the name), MKT-20802.2 (the reader), MKT-20802.3 (limits)
- **What it does:** Shows an item under its owner's name with the co-publisher beside it, and never lets a reader take one for the other.
- **Rules and edge cases:**
  - 1. The item shows its owner's name where it shows one publisher and the app never swaps in the co-publisher's.
  - 2. A co-publisher's name appears beside the owner's in the same line and the app never puts it in a separate credit block.
  - 3. The app never links the item to the co-publisher's page in place of the owner's.
  - 4. The app never shows the two names as one publisher with two parts.
  - 5. A search for the co-publisher's name finds the item, on the rule in MKT-19900.
  - 6. The app never shows the co-publisher's other items on this item's page.
  - 7. The app never shows a reader a different name on the item's own page and its listing, on the rule in MKT-20700.
- **Data:** the item's own record with its publishers.
- **API and events:** none.
- **UI:** the item page; states: two names.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-20800.
- **Acceptance:**
  - [ ] Owner first.
  - [ ] Co-publisher beside.
  - [ ] Owner's link kept.
  - [ ] Found by either name.
  - [ ] Same name in both places.
- **Test plan:** unit (names shown), manual script (search the co-publisher's name).
- **Sources:** our design.
- **Baseline:** no rule covers the names a co-published item shows at commit 37105ab.
- **Arabic and RTL:** Both names keep their own direction in the same line.

### MKT-20803 A co-publisher and the item's own updates

- **Parent / sub-features:** child of MKT-20800, children MKT-20803.1 (the update), MKT-20803.2 (the reader), MKT-20803.3 (limits)
- **What it does:** Lets either publisher ship a version, and never lets a reader get a version the owner did not see.
- **Rules and edge cases:**
  - 1. A version a co-publisher publishes reaches readers the same way the owner's does.
  - 2. The app never asks readers to check which publisher shipped a version.
  - 3. The app never holds a co-publisher's version for the owner's own press, on the rule in MKT-20800.
  - 4. The app never shows two versions of the item at once because both publishers pressed publish.
  - 5. A version the owner takes back is taken back for readers of both publishers, on the rule in MKT-19802.
  - 6. The app never counts a co-publisher's version as a different item's, on the rule in MKT-19600.
  - 7. The app never changes the changelog's own version numbers when the other publisher edits them, on the rule in MKT-20702.
- **Data:** the item's own versions.
- **API and events:** none.
- **UI:** the item page; states: version from either publisher.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record and its versions.
- **Dependencies:** MKT-20800.
- **Acceptance:**
  - [ ] Either publisher ships.
  - [ ] One version at a time.
  - [ ] Take-back applies to all.
  - [ ] Counted as one item.
  - [ ] Numbers kept.
- **Test plan:** unit (version from a co-publisher), manual script (publish a version as the co-publisher and update the item).
- **Sources:** our design.
- **Baseline:** no rule covers a version shipped by a co-publisher at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20804 A co-publisher who hides the item

- **Parent / sub-features:** child of MKT-20800, children MKT-20804.1 (the hide), MKT-20804.2 (the reader), MKT-20804.3 (limits)
- **What it does:** Refuses a co-publisher's own attempt to hide or withdraw an item, and never leaves the owner without a way to know.
- **Rules and edge cases:**
  - 1. A co-publisher cannot hide the item and the app refuses the change, on the rule in MKT-20800.
  - 2. The app never applies half of the change and leaves the item hidden with no way back.
  - 3. The owner can hide the item alone and the app never asks the co-publisher to agree.
  - 4. The app never tells readers about a refused change.
  - 5. A co-publisher who was refused sees one line and the app never shows it again.
  - 6. The app never counts a refused hide as a report against the co-publisher, on the rule in MKT-20102.
  - 7. The item's own page stays as it was after the refusal, on the rule in MKT-20603.
- **Data:** the item's own record.
- **API and events:** none.
- **UI:** the item page; states: hide refused.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-20800.
- **Acceptance:**
  - [ ] Refused.
  - [ ] Nothing half done.
  - [ ] Owner can hide.
  - [ ] One line only.
  - [ ] Not counted as a report.
- **Test plan:** unit (refused hide), manual script (try to hide an item as the co-publisher).
- **Sources:** our design.
- **Baseline:** no rule covers a co-publisher hiding an item at commit 37105ab.
- **Arabic and RTL:** Direction independent.
