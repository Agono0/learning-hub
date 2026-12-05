# 07.179 Design marketplace: an item installed twice on one device

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What counts as an install is MKT-13201 and a saved item the user also installed is MKT-14400. Installs are read through `packages/core/src/plugin.ts`.

### MKT-17900 An item installed twice on one device

- **Parent / sub-features:** child of MKT-13201, children MKT-17900.1 (the installs), MKT-17900.2 (the item), MKT-17900.3 (limits)
- **What it does:** Keeps one item from running twice on a device because it was installed twice.
- **Rules and edge cases:**
  - 1. An item installed twice on one device runs once and the app never shows two entries for it in the reader's list.
  - 2. The app keeps the reader's own settings from the second install where they differ from the first.
  - 3. The app never counts two installs for one item on one device, on the rule in MKT-13201.
  - 4. The app never shows a line about a second install.
  - 5. The app keeps the item's own version as the newer of the two.
  - 6. Removing the item removes it once and the app never leaves a second copy behind, on the rule in MKT-11100.
  - 7. A reader who installs the same item again after removing it gets one entry.
- **Data:** the device's own install list.
- **API and events:** none.
- **UI:** the installed list; states: installed once, installed twice.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-13201, MKT-11100.
- **Acceptance:**
  - [ ] Runs once.
  - [ ] One entry.
  - [ ] Settings kept.
  - [ ] One install counted.
  - [ ] One removal.
- **Test plan:** unit (double install), manual script (install one item twice from two tabs).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds installs at commit 37105ab and no rule covers one item installed twice on one device.
- **Arabic and RTL:** Direction independent.

### MKT-17901 An item installed on a device it cannot run on

- **Parent / sub-features:** child of MKT-17900, children MKT-17901.1 (the device), MKT-17901.2 (the list), MKT-17901.3 (limits)
- **What it does:** Keeps an install on an unsupported device from counting or showing as working.
- **Rules and edge cases:**
  - 1. An item installed on a device that cannot run it shows in the list with one line saying so and the app never shows it as running.
  - 2. The app never counts that install for the publisher's numbers, on the rule in MKT-13201.
  - 3. The app keeps the item's own settings for a device that can run it.
  - 4. The app never removes the item from the reader's account because one device cannot run it.
  - 5. The app never shows a line about a device's limits on another device.
  - 6. A reader who installs it on a device that can run it finds it working there.
  - 7. The app keeps the item's page readable on the device that cannot run it.
- **Data:** the device's own install list.
- **API and events:** none.
- **UI:** the installed list; states: cannot run here.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17900, MKT-13201.
- **Acceptance:**
  - [ ] One line about the device.
  - [ ] Not counted.
  - [ ] Settings kept.
  - [ ] Item not removed.
  - [ ] Works on a device that can run it.
- **Test plan:** unit (device support check), manual script (install an item on a device it does not support).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an install on a device that cannot run the item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17902 An item installed twice with different settings

- **Parent / sub-features:** child of MKT-17900, children MKT-17902.1 (the settings), MKT-17902.2 (the reader), MKT-17902.3 (limits)
- **What it does:** Keeps one item's settings from being overwritten by a second install with no settings.
- **Rules and edge cases:**
  - 1. A second install with no settings of its own keeps the reader's earlier settings and the app never resets them.
  - 2. The app never merges two sets of settings field by field.
  - 3. The app keeps the settings the reader chose last where the second install carried its own.
  - 4. The app never shows a line about settings.
  - 5. The app keeps the item's own defaults out of the reader's list of choices.
  - 6. The app keeps each setting's own value as the item stores it.
  - 7. A reader who removes the item and installs it again starts from the item's own defaults.
- **Data:** the reader's own settings for the item.
- **API and events:** none.
- **UI:** the item page; states: settings kept.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17900.
- **Acceptance:**
  - [ ] Earlier settings kept.
  - [ ] No field merge.
  - [ ] Last chosen values kept.
  - [ ] No line shown.
  - [ ] Fresh defaults after a removal.
- **Test plan:** unit (settings on reinstall), manual script (set options, install again, check the options).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a second install with different settings at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17903 An item installed twice on two devices

- **Parent / sub-features:** child of MKT-17900, children MKT-17903.1 (the two devices), MKT-17903.2 (the count), MKT-17903.3 (limits)
- **What it does:** Keeps one reader's two devices from counting as two installs of the item for the publisher.
- **Rules and edge cases:**
  - 1. An item installed on two of one reader's devices counts once for the publisher, on the rule in MKT-13201.
  - 2. The app keeps each device's own settings apart.
  - 3. The app never removes the item from one device when it is removed from the other, on the rule in MKT-17703.
  - 4. The app never shows a line about devices in a publisher's numbers.
  - 5. The app keeps a reader's two installs apart from two readers' installs.
  - 6. The app never counts an install twice for one reader who signs in on a device they already used.
  - 7. A publisher's own numbers state installs by readers and the app never states devices, on the rule in MKT-4700.
- **Data:** the reader's own installs.
- **API and events:** none.
- **UI:** the publisher page; states: one reader, two devices.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17900, MKT-13201, MKT-17703.
- **Acceptance:**
  - [ ] Counted once.
  - [ ] Settings apart.
  - [ ] Removal per device.
  - [ ] Numbers by readers.
  - [ ] No device line.
- **Test plan:** unit (install count per reader), manual script (install one item on two devices and read the publisher's numbers).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers one reader's two devices and the install count at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17904 What a second install never does

- **Parent / sub-features:** child of MKT-17900, children MKT-17904.1 (no double), MKT-17904.2 (no report), MKT-17904.3 (limits)
- **What it does:** Keeps a second install from running twice, resetting settings or inflating a count.
- **Rules and edge cases:**
  - 1. A second install never starts a second copy of the item on the same device.
  - 2. The app never resets the reader's settings for a second install, on the rule in MKT-17902.
  - 3. The app never counts a second install as a new reader.
  - 4. The app never reports how many times a reader installed one item.
  - 5. The app never shows the reader a second entry for one item in the list, on the rule in MKT-17900.
  - 6. The app never tells a publisher that a reader installed the same item twice.
  - 7. The help states in one sentence that one item runs once on a device.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17900, MKT-17902.
- **Acceptance:**
  - [ ] One copy runs.
  - [ ] Settings kept.
  - [ ] One reader counted.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (install an item twice and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a second install may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
