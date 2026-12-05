# 07.163 Design marketplace: an installed item the reader hides

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The installed list is MKT-10700 and hiding a saved item is MKT-13700. Installs are read through `packages/db/src/repos/online.ts`.

### MKT-16300 An installed item the reader hides

- **Parent / sub-features:** child of MKT-10700, children MKT-16300.1 (the hide), MKT-16300.2 (the list), MKT-16300.3 (limits)
- **What it does:** Takes an installed item out of the reader's installed list without taking it off the device.
- **Rules and edge cases:**
  - 1. Hiding an installed item keeps it installed and the app never removes its files.
  - 2. The app never shows the hidden item in the installed list and the app never shows it greyed out.
  - 3. The app keeps the pages that use the item working and the app never changes their blocks, on the rule in MKT-11100.
  - 4. The app keeps the item's install count and the app never lowers it, on the rule in MKT-13201.
  - 5. The app never hides an item on its own.
  - 6. The app shows the hidden item again from the list's own control and the app never asks for a reason.
  - 7. The app never shows a line after a hide.
- **Data:** item_prefs.hidden per reader, migration 040.
- **API and events:** PATCH `/api/marketplace/installs/:itemId` with `hidden`.
- **UI:** the installed list; states: shown, hidden.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-10700, MKT-13700, MKT-11100.
- **Acceptance:**
  - [ ] Still installed.
  - [ ] Not in the list.
  - [ ] Pages keep working.
  - [ ] Count unchanged.
  - [ ] No line shown.
- **Test plan:** unit (hide an install), manual script (hide an installed item and open a page using it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds install rows at commit 37105ab with no hidden flag.
- **Arabic and RTL:** Direction independent.

### MKT-16301 A hidden installed item that gets an update

- **Parent / sub-features:** child of MKT-16300, children MKT-16301.1 (the update), MKT-16301.2 (the list), MKT-16301.3 (limits)
- **What it does:** Keeps a hidden item updated without putting it back in the list.
- **Rules and edge cases:**
  - 1. A hidden installed item still gets its updates and the app never leaves it on an old version, on the rule in MKT-7400.
  - 2. The app never shows the hidden item in the list for its update.
  - 3. The app keeps the item's pages working through the update and the app never breaks a block.
  - 4. The app never shows a line about an update for a hidden item.
  - 5. The app never counts a hidden item's update as a new install, on the rule in MKT-13201.
  - 6. The app never unhides an item to show an update.
  - 7. The app keeps the reader's own edits on pages that use the item, on the rule in MKT-10800.
- **Data:** item files updated per install.
- **API and events:** the update writes the item's files.
- **UI:** the installed list; states: hidden and updated.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16300, MKT-7400, MKT-10800.
- **Acceptance:**
  - [ ] Updated while hidden.
  - [ ] Not shown in the list.
  - [ ] Pages keep working.
  - [ ] Not counted as new.
  - [ ] No line shown.
- **Test plan:** unit (update a hidden install), manual script (hide an item, update it, open a page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an update for a hidden install at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16302 Hiding every installed item

- **Parent / sub-features:** child of MKT-16300, children MKT-16302.1 (the list), MKT-16302.2 (the reader), MKT-16302.3 (limits)
- **What it does:** Keeps the installed list readable when the reader hides everything in it.
- **Rules and edge cases:**
  - 1. An installed list whose items are all hidden shows the same plain page as an empty list and the app never shows an error, on the rule in MKT-4200.
  - 2. The app keeps every item installed and the app never removes one for the list being empty.
  - 3. The app keeps the control to show hidden items on the page.
  - 4. The app never shows a count of hidden items.
  - 5. The app never shows a line suggesting the reader unhide something.
  - 6. The app keeps the reader's place on the page when the last item is hidden.
  - 7. The app never removes a hidden item for space, on the rule in MKT-7600.
- **Data:** item_prefs per reader.
- **API and events:** none.
- **UI:** the installed list; states: all hidden, some shown.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16300, MKT-4200, MKT-7600.
- **Acceptance:**
  - [ ] Plain page shown.
  - [ ] Items still installed.
  - [ ] Show control present.
  - [ ] No count.
  - [ ] No line shown.
- **Test plan:** unit (all hidden), manual script (hide every installed item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an installed list with everything hidden at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16303 A hidden installed item on another device

- **Parent / sub-features:** child of MKT-16300, children MKT-16303.1 (the other device), MKT-16303.2 (the list), MKT-16303.3 (limits)
- **What it does:** Keeps a hidden install hidden across the reader's devices.
- **Rules and edge cases:**
  - 1. A hidden installed item stays hidden on the reader's other devices and the app never shows it there.
  - 2. The app keeps the item installed on every device that had it and the app never removes it, on the rule in MKT-13000.
  - 3. The app never hides an item on another device that never had it installed.
  - 4. The app never shows a line about another device.
  - 5. The app keeps each device's own pages working.
  - 6. The app never counts a hide twice when two devices send the same one.
  - 7. The app keeps the reader's saved item apart from the hidden install, on the rule in MKT-9500.
- **Data:** item_prefs per reader.
- **API and events:** the hide reaches the other devices.
- **UI:** the installed list on two devices; states: hidden on both.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16300, MKT-13000, MKT-9500.
- **Acceptance:**
  - [ ] Hidden on both.
  - [ ] Still installed.
  - [ ] Not hidden where absent.
  - [ ] No line shown.
  - [ ] Saved item separate.
- **Test plan:** unit (hide across devices), manual script (hide on one device, open the list on the other).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a hide across devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16304 What a hide never does

- **Parent / sub-features:** child of MKT-16300, children MKT-16304.1 (no uninstall), MKT-16304.2 (no report), MKT-16304.3 (limits)
- **What it does:** Keeps a hide from uninstalling, reporting or hiding an item for anyone else.
- **Rules and edge cases:**
  - 1. A hide never uninstalls an item and never removes its files, on the rule in MKT-11100.
  - 2. The app never hides the item from the reader's search results, on the rule in MKT-9400.
  - 3. The app never hides an item for another reader on the same device, on the rule in MKT-15003.
  - 4. The app never reports a hide and never counts hidden installs.
  - 5. The app never tells a publisher that a reader hid their item.
  - 6. The app never lowers an item's install count for a hide, on the rule in MKT-13201.
  - 7. The help states in one sentence that hiding an installed item keeps it on the device.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16300, MKT-9400, MKT-15003.
- **Acceptance:**
  - [ ] No uninstall.
  - [ ] Still in search.
  - [ ] Other readers unaffected.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (hide an installed item and search for it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a hide may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
