# 07.242 Design marketplace: an item's own system requirements before install

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The install control is MKT-5700, what an installed item contains is MKT-3000, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24200 An item's own system requirements before install

- **Parent / sub-features:** child of MKT-5700, children MKT-24200.1 (the line), MKT-24200.2 (the reader), MKT-24200.3 (limits)
- **What it does:** Shows a reader what an item needs from their own app before they install it, and never hides a need the item states.
- **Rules and edge cases:**
  - 1. An item's own requirements show beside the install control, on the rule in MKT-5700.
  - 2. The app never installs an item that needs a newer app than the reader runs, on the rule in MKT-24201.
  - 3. A reader who opens the item sees every need the publisher states, on the rule in MKT-3000.
  - 4. The app never adds a need the publisher did not state, on the rule in MKT-24204.
  - 5. An item that needs nothing from the app shows a plain line, on the rule in MKT-5700.
  - 6. The app never words a requirement as a promise that the item works on the reader's device, on the rule in MKT-24100.
  - 7. A requirement shows in the same words on the item's own page and in its install sheet.
- **Data:** the item's own requirements.
- **API and events:** none.
- **UI:** the listing; states: needs stated, none.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-5700.
- **Acceptance:**
  - [ ] Line beside install.
  - [ ] No install on a short app.
  - [ ] Every need shown.
  - [ ] Nothing added.
  - [ ] Same words twice.
- **Test plan:** unit (requirements stored), manual script (read an item with a stated need).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own record at commit 37105ab and no rule covers requirements before install.
- **Arabic and RTL:** The line follows the page's own direction.

### MKT-24201 An item that needs a newer app than the reader runs

- **Parent / sub-features:** child of MKT-24200, children MKT-24201.1 (the block), MKT-24201.2 (the reader), MKT-24201.3 (limits)
- **What it does:** Keeps the install from going ahead when the item needs a newer app, and never leaves the reader without a way forward.
- **Rules and edge cases:**
  - 1. An install stops when the item needs a newer app, on the rule in MKT-24200.
  - 2. The app never starts a partial install of an item that needs a newer app, on the rule in MKT-3000.
  - 3. A reader who sees the stop sees which app version the item needs, on the rule in MKT-24200.
  - 4. The app never offers an item that needs a newer app on a device that cannot get one.
  - 5. A reader who updates the app installs the item the same way afterwards, on the rule in MKT-5700.
  - 6. The app never counts a stopped install as an install in the item's own count, on the rule in MKT-13200.
  - 7. A stop leaves the reader's own page as it was, on the rule in MKT-24204.
- **Data:** the item's own requirements.
- **API and events:** none.
- **UI:** the listing; states: blocked.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24200.
- **Acceptance:**
  - [ ] Install stopped.
  - [ ] Nothing partial.
  - [ ] Version named.
  - [ ] Not counted.
  - [ ] Page unchanged.
- **Test plan:** unit (version check), manual script (install an item that needs a newer app).
- **Sources:** our design.
- **Baseline:** no rule covers an item that needs a newer app at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24202 A publisher who states no requirements

- **Parent / sub-features:** child of MKT-24200, children MKT-24202.1 (the silence), MKT-24202.2 (the reader), MKT-24202.3 (limits)
- **What it does:** Shows a plain line when a publisher states nothing, and never fills the gap with a guess about what the item needs.
- **Rules and edge cases:**
  - 1. A publisher who states nothing shows a line saying the item states nothing, on the rule in MKT-24200.
  - 2. The app never fills in a need the publisher did not state, on the rule in MKT-24204.
  - 3. A reader who installs an item with no stated need gets the same install as any other, on the rule in MKT-5700.
  - 4. The app never blocks an install because a publisher stated nothing.
  - 5. An item whose own record was checked and holds nothing shows the plain line too, on the rule in MKT-24200.
  - 6. The app never tells a reader that an item with no stated need works everywhere.
  - 7. A publisher who adds a need later shows it on the next look, on the rule in MKT-24200.
- **Data:** the item's own requirements.
- **API and events:** none.
- **UI:** the listing; states: nothing stated.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24200.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] Nothing filled in.
  - [ ] Install as usual.
  - [ ] No block.
  - [ ] Later need shows.
- **Test plan:** unit (empty requirements), manual script (read an item with nothing stated).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who states no requirements at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24203 A requirement that changed after the reader installed

- **Parent / sub-features:** child of MKT-24200, children MKT-24203.1 (the change), MKT-24203.2 (the reader), MKT-24203.3 (limits)
- **What it does:** Tells a reader who already has an item when its own needs grow, and never turns the item off for them on its own.
- **Rules and edge cases:**
  - 1. An item whose needs grow shows the new need to a reader who has it, on the rule in MKT-24200.
  - 2. The app never turns an installed item off because its needs grew, on the rule in MKT-3000.
  - 3. A reader whose own app meets the new need sees no line, on the rule in MKT-24201.
  - 4. The app never counts the new need as a new install, on the rule in MKT-13200.
  - 5. An item whose needs grow while a reader has it working keeps working, on the rule in MKT-3000.
  - 6. The app never tells the reader to update the item on its own, on the rule in MKT-6400.
  - 7. A reader who removes the item keeps the line out of their own record, on the rule in MKT-14400.
- **Data:** the item's own requirements.
- **API and events:** none.
- **UI:** the listing; states: need grew.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24200.
- **Acceptance:**
  - [ ] New need shown.
  - [ ] Item still on.
  - [ ] No line when met.
  - [ ] Not a new install.
  - [ ] Still working.
- **Test plan:** unit (requirement change), manual script (grow a need on an installed item).
- **Sources:** our design.
- **Baseline:** no rule covers a requirement that changed after install at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24204 What a requirement line never changes

- **Parent / sub-features:** child of MKT-24200, children MKT-24204.1 (the limits), MKT-24204.2 (the reader), MKT-24204.3 (limits)
- **What it does:** Keeps a requirement line a statement by the publisher, and never a change to the item, its price, or the reader's own app.
- **Rules and edge cases:**
  - 1. A requirement line never changes the item's own price or version, on the rule in MKT-11000.
  - 2. A requirement line never changes the licence, on the rule in MKT-9100.
  - 3. A requirement line never changes the reader's own app settings, on the rule in MKT-5700.
  - 4. A requirement line never changes an item's own count of installs, on the rule in MKT-13200.
  - 5. A requirement line never reaches another item's own page.
  - 6. A requirement line never changes what a search finds, on the rule in MKT-19900.
  - 7. A requirement line never changes what a reader who bought keeps, on the rule in MKT-9300.
- **Data:** the item's own requirements.
- **API and events:** none.
- **UI:** the listing; states: any requirement.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24200.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Licence untouched.
  - [ ] App untouched.
  - [ ] Count unchanged.
  - [ ] Purchase kept.
- **Test plan:** unit (line has no other effect), manual script (read two items with different needs).
- **Sources:** our design.
- **Baseline:** no rule covers what a requirement line never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
