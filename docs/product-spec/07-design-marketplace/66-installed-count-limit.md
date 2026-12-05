# 07.66 Design marketplace: how many items a reader can have installed

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the install path. Everything below is our design unless a Sources line says otherwise. Publisher limits are MKT-4500s and item size is MKT-5500s; this covers the reader's own limit.

### MKT-6600 The limit and what it protects

- **Parent / sub-features:** child of MKT-4700, children MKT-6600.1 (limit), MKT-6600.2 (reason), MKT-6600.3 (limits)
- **What it does:** Sets a ceiling on installed items so a device does not fill up and the app stays responsive, and says so plainly.
- **Rules and edge cases:**
  - 1. There is a maximum number of installed items, and it is a fixed number rather than a device rating.
  - 2. The limit counts items, not scenes or files, so a pack with many scenes counts as one item.
  - 3. The app states the limit and the current count on the installed list, so a reader can see where they stand.
  - 4. The limit is the same for every reader and is never raised by a purchase.
  - 5. The app never counts an item twice when it is installed on two devices, since the count is per device (MKT-6501).
  - 6. A test asserts the limit counts items and that the count is per device.
  - 7. A test asserts no purchase raises the limit.
- **Data:** install count.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] Fixed limit.
  - [ ] Counts items.
  - [ ] Count shown.
  - [ ] Never raised by a purchase.
- **Test plan:** unit (counting), integration (install to the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no reader side limit.
- **Arabic and RTL:** Counts use locale digits.

### MKT-6601 At the limit

- **Parent / sub-features:** child of MKT-6600, children MKT-6601.1 (refuse), MKT-6601.2 (choice), MKT-6601.3 (limits)
- **What it does:** Keeps a reader from being blocked with no way forward when the limit is reached.
- **Rules and edge cases:**
  - 1. An install at the limit is refused, and the line states the limit and that an item has to be removed first.
  - 2. The refusal offers one action to open the installed list, where removal lives, and never removes anything itself.
  - 3. Nothing is downloaded and no history row is added for a refused install.
  - 4. Updating an already installed item is allowed at the limit, since it does not add an item.
  - 5. A test asserts a refused install adds no history row and that an update is still allowed.
  - 6. A test asserts nothing is removed automatically.
  - 7. A test asserts the refusal offers the installed list.
- **Data:** install count.
- **API and events:** none.
- **UI:** a refusal with one action.
- **Repo placement:** install path.
- **Dependencies:** MKT-6600.
- **Acceptance:**
  - [ ] Refused with the limit stated.
  - [ ] Removal left to the reader.
  - [ ] Updates still allowed.
  - [ ] No history row.
- **Test plan:** unit (limit check), integration (install at the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule at the limit.
- **Arabic and RTL:** The line is translated.

### MKT-6602 The count when an item is removed or damaged

- **Parent / sub-features:** child of MKT-6600, children MKT-6602.1 (removed), MKT-6602.2 (needs repair), MKT-6602.3 (limits)
- **What it does:** Keeps the count honest when an item's state changes, since a count that drifts blocks installs for no reason.
- **Rules and edge cases:**
  - 1. Removing an item lowers the count at once, and the installed list shows the new count.
  - 2. An item that needs repair still counts, since its files are on the device (MKT-5702).
  - 3. An item that is no longer available still counts while it is installed (MKT-5802 rule 1).
  - 4. A cancelled install never counts (MKT-5701 rule 2).
  - 5. The count is recomputed from the installed list on each open rather than kept as a separate number, so it cannot drift.
  - 6. A test asserts a repair still counts and a removal lowers the count at once.
  - 7. A test asserts the count is derived from the list.
- **Data:** install count.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-6600.
- **Acceptance:**
  - [ ] Removal lowers at once.
  - [ ] Repair still counts.
  - [ ] Unavailable still counts.
  - [ ] Count derived, never stored separately.
- **Test plan:** unit (count derivation), integration (remove and repair).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for count changes.
- **Arabic and RTL:** Counts use locale digits.

### MKT-6603 What a reader is told about the limit

- **Parent / sub-features:** child of MKT-6600, children MKT-6603.1 (stated), MKT-6603.2 (no upsell), MKT-6603.3 (limits)
- **What it does:** Keeps the limit from being a surprise at the moment a reader wants something.
- **Rules and edge cases:**
  - 1. The installed list states the limit and the count before the limit is reached, not only when it is hit.
  - 2. The item page states the count and the limit in the installed state, so a reader can see it there.
  - 3. No copy offers to raise the limit, and there is no paid tier, credit or subscription that changes it.
  - 4. No copy calls the limit a plan, a quota or a capacity.
  - 5. The help states the limit and that an item has to be removed to make room, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no raise the limit action or offer exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-6600.
- **Acceptance:**
  - [ ] Limit stated before it is hit.
  - [ ] Shown on the item page too.
  - [ ] No paid raise.
  - [ ] Not called a plan or quota.
- **Test plan:** copy review, unit (no offer).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.

### MKT-6604 What the limit does not claim

- **Parent / sub-features:** child of MKT-6600, children MKT-6604.1 (no device claim), MKT-6604.2 (wording), MKT-6604.3 (limits)
- **What it does:** Keeps the limit from being read as a statement about the reader's device or about the app's speed.
- **Rules and edge cases:**
  - 1. No copy says the limit is what the device can handle, since the number is the app's own.
  - 2. No copy promises the app stays fast up to the limit, since it does not measure that.
  - 3. No copy says the limit is temporary, will change or is being reviewed.
  - 4. The app never enforces the limit differently for a device with more storage.
  - 5. The help states that the limit is fixed, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no device capability or speed claim exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-6600.
- **Acceptance:**
  - [ ] No device claim.
  - [ ] No speed promise.
  - [ ] Not called temporary.
  - [ ] Fixed, stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
