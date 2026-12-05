# 07.297 Design marketplace: an item a reader installs on a tablet and a phone at once

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a reader moves to another device is MKT-25900, a device with two accounts is MKT-26300, and install records live in `packages/db/src/repos/canvas.ts`.

### MKT-29700 An item a reader installs on a tablet and a phone at once

- **Parent / sub-features:** child of MKT-25900, children MKT-29700.1 (the two devices), MKT-29700.2 (the publisher), MKT-29700.3 (limits)
- **What it does:** Lets one reader use an item on a tablet and a phone at the same time within their own licence, and never counts the second device as a second reader.
- **Rules and edge cases:**
  - 1. A reader who bought an item installs it on a tablet and a phone within their own licence, on the rule in MKT-25900.
  - 2. The app never counts a second device as a second reader, on the rule in MKT-29704.
  - 3. A reader who installs on both sees the item's own licence in plain words, on the rule in MKT-29700.
  - 4. The app never charges a reader twice for a second device, on the rule in MKT-29704.
  - 5. A publisher who sees the installs sees two devices on one reader, on the rule in MKT-29701.
  - 6. The app never counts a device install as a sale, on the rule in MKT-29704.
  - 7. A reader who removes the item from one device keeps it on the other, on the rule in MKT-29700.
- **Data:** the reader's own licence and devices.
- **API and events:** none.
- **UI:** the item page; states: two devices.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for install records.
- **Dependencies:** MKT-25900.
- **Acceptance:**
  - [ ] Both devices install.
  - [ ] One reader counted.
  - [ ] Licence in plain words.
  - [ ] No second charge.
  - [ ] Other device kept on removal.
- **Test plan:** unit (two-device path), manual script (install on a tablet and a phone with one account).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds install records at commit 37105ab and no rule covers one reader on two devices at once.
- **Arabic and RTL:** The licence words read in the reader's own direction.

### MKT-29701 A publisher who sets how many devices one reader may use

- **Parent / sub-features:** child of MKT-29700, children MKT-29701.1 (the count), MKT-29701.2 (the publisher), MKT-29701.3 (limits)
- **What it does:** Lets a publisher set a device count for an item, and never applies a new count to readers who already bought.
- **Rules and edge cases:**
  - 1. A publisher sets a device count on the item's own page, on the rule in MKT-29700.
  - 2. The app never applies a new count to readers who already bought, on the rule in MKT-29704.
  - 3. A publisher who sets a count sees it in plain words on the listing, on the rule in MKT-29701.
  - 4. The app never sets a count the publisher did not pick, on the rule in MKT-29701.
  - 5. A reader who bought before the change keeps their own count, on the rule in MKT-29700.
  - 6. The app never counts a changed count as a new version of the item, on the rule in MKT-29704.
  - 7. A reader who reads the listing sees the count before buying, on the rule in MKT-29701.
- **Data:** the item's own device count.
- **API and events:** none.
- **UI:** the publisher's own page; states: count set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for install records.
- **Dependencies:** MKT-29700.
- **Acceptance:**
  - [ ] Count settable.
  - [ ] Earlier buyers unaffected.
  - [ ] Count shown in words.
  - [ ] Count shown before buying.
  - [ ] No new version counted.
- **Test plan:** unit (count path), manual script (set a count and check an earlier buyer's own devices).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who sets a device count at commit 37105ab.
- **Arabic and RTL:** The count reads in the reader's own direction.

### MKT-29702 A reader over their own device count

- **Parent / sub-features:** child of MKT-29700, children MKT-29702.1 (the limit reached), MKT-29702.2 (the publisher), MKT-29702.3 (limits)
- **What it does:** Says plainly when a reader has used every device their licence allows, and never removes the item from a device on its own.
- **Rules and edge cases:**
  - 1. A reader at their own device count sees one plain line and a way to free a device, on the rule in MKT-29700.
  - 2. The app never removes an item from a device on its own, on the rule in MKT-29704.
  - 3. A reader who frees a device sees the item leave that device only, on the rule in MKT-29702.
  - 4. The app never frees a device the reader did not pick, on the rule in MKT-29702.
  - 5. A publisher who sees the line sees no reader's own device names, on the rule in MKT-29701.
  - 6. The app never counts a refused install as a broken licence, on the rule in MKT-29704.
  - 7. A reader who frees a device can install on the new one at once, on the rule in MKT-29702.
- **Data:** the reader's own licence and devices.
- **API and events:** none.
- **UI:** the item page; states: limit reached.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for install records.
- **Dependencies:** MKT-29700.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing removed on its own.
  - [ ] Only the picked device freed.
  - [ ] No device names to publishers.
  - [ ] Install works after freeing.
- **Test plan:** unit (limit path), manual script (fill the count and install once more).
- **Sources:** our design.
- **Baseline:** no rule covers a reader over their own device count at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-29703 A device a reader no longer has

- **Parent / sub-features:** child of MKT-29700, children MKT-29703.1 (the lost device), MKT-29703.2 (the publisher), MKT-29703.3 (limits)
- **What it does:** Lets a reader free a device they lost or broke, and never needs the device itself to be present.
- **Rules and edge cases:**
  - 1. A reader frees a lost device from their own list without the device, on the rule in MKT-29700.
  - 2. The app never needs the old device to be online to free it, on the rule in MKT-29704.
  - 3. A reader who frees a lost device sees the item leave that device at once, on the rule in MKT-29703.
  - 4. The app never shows a lost device's own name to anyone else, on the rule in MKT-29703.
  - 5. A publisher who sees the change sees only the count, on the rule in MKT-29701.
  - 6. The app never counts a freed lost device as a refund, on the rule in MKT-29704.
  - 7. A reader who finds the device again can install the item on it, on the rule in MKT-29703.
- **Data:** the reader's own devices.
- **API and events:** none.
- **UI:** the reader's own list; states: device freed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for install records.
- **Dependencies:** MKT-29700.
- **Acceptance:**
  - [ ] Free without the device.
  - [ ] No online requirement.
  - [ ] Item leaves at once.
  - [ ] Device name kept private.
  - [ ] Reinstall possible later.
- **Test plan:** unit (free path), manual script (free a device that is switched off).
- **Sources:** our design.
- **Baseline:** no rule covers a device a reader no longer has at commit 37105ab.
- **Arabic and RTL:** The device's own name reads in the reader's direction.

### MKT-29704 What a device install never changes

- **Parent / sub-features:** child of MKT-29700, children MKT-29704.1 (the limits), MKT-29704.2 (the publisher), MKT-29704.3 (limits)
- **What it does:** Keeps a device install a copy on a device, and never a change to the licence, the price or the reader's own record.
- **Rules and edge cases:**
  - 1. An install never changes the item's own price, on the rule in MKT-25600.
  - 2. An install never changes the item's own licence for other readers, on the rule in MKT-27800.
  - 3. An install never changes a reader's own purchase record, on the rule in MKT-29704.
  - 4. An install never changes the item's own version, on the rule in MKT-26800.
  - 5. An install never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. An install never changes another reader's own device list, on the rule in MKT-29704.
  - 7. An install never changes what the marketplace stores about a reader beyond their devices, on the rule in MKT-29704.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any install.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for install records.
- **Dependencies:** MKT-29700.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchase record kept.
  - [ ] Version kept.
  - [ ] Other readers kept.
- **Test plan:** unit (no stored change), manual script (install on two devices and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a device install never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
