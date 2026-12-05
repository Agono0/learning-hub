# 07.203 Design marketplace: what an item brings when it installs

**Status:** reachable - `packages/core/src/plugin-loader.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item's install manifest is MKT-706, an item's size is MKT-4501, and a licence the reader accepts is MKT-16200.

### MKT-20300 What an item brings when it installs

- **Parent / sub-features:** child of MKT-706, children MKT-20300.1 (the manifest), MKT-20300.2 (the reader), MKT-20300.3 (limits)
- **What it does:** Says what an item brings with it before the reader installs, and never installs a file the item's own manifest does not name.
- **Rules and edge cases:**
  - 1. The item's page lists what the item brings, in the item's own words and not in a list of file names.
  - 2. The app never installs a file the manifest does not name.
  - 3. The app never downloads anything after the install that the manifest did not name, on the rule in MKT-20201.
  - 4. The app never installs an item whose manifest names a file it cannot check, on the rule in MKT-706.
  - 5. The app never shows the reader a manifest it cannot read as a list of files.
  - 6. The app never says an item brings nothing when its manifest is empty and says the item brings no files instead.
  - 7. The app never adds a file of its own to an item's install.
- **Data:** the item's own manifest.
- **API and events:** none.
- **UI:** the item page; states: manifest read, manifest empty.
- **Repo placement:** `packages/core/src/plugin.ts` for the manifest; `packages/core/src/plugin-loader.ts` for the install.
- **Dependencies:** MKT-706.
- **Acceptance:**
  - [ ] What it brings stated.
  - [ ] Only named files installed.
  - [ ] Nothing downloaded after.
  - [ ] Nothing added.
  - [ ] Empty manifest stated.
- **Test plan:** unit (manifest check), manual script (install an item and compare its files with its manifest).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the manifest at commit 37105ab and no rule covers what an item brings.
- **Arabic and RTL:** The list follows the reader's own language.

### MKT-20301 An item that brings its own fonts

- **Parent / sub-features:** child of MKT-20300, children MKT-20301.1 (the font), MKT-20301.2 (the reader), MKT-20301.3 (limits)
- **What it does:** Says when an item brings a font, and never installs a font the reader's device cannot use.
- **Rules and edge cases:**
  - 1. An item that brings a font says so before the install and the app never installs it quietly.
  - 2. The app never installs a font for the whole device and keeps it inside the item's own screens.
  - 3. A font the item brings never replaces the app's own fonts.
  - 4. The app never installs a font the licence does not allow to be copied, on the rule in MKT-16200.
  - 5. The app never shows a font's name to a reader who did not open the item.
  - 6. Taking the item out removes the font and the app never leaves it behind.
  - 7. The app never fetches a font from the network after the install.
- **Data:** the item's own files.
- **API and events:** none.
- **UI:** the item page; states: font brought, none.
- **Repo placement:** `packages/core/src/plugin.ts` for the manifest; `packages/core/src/plugin-loader.ts` for the install.
- **Dependencies:** MKT-20300.
- **Acceptance:**
  - [ ] Stated before install.
  - [ ] Kept inside the item.
  - [ ] App fonts unchanged.
  - [ ] Removed with the item.
  - [ ] No network fetch.
- **Test plan:** unit (font install and removal), manual script (install an item that brings a font).
- **Sources:** our design.
- **Baseline:** no rule covers an item that brings a font at commit 37105ab; the manifest is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** A font that lacks the reader's script falls back the way the app's own fonts do.

### MKT-20302 An item that brings a sound

- **Parent / sub-features:** child of MKT-20300, children MKT-20302.1 (the sound), MKT-20302.2 (the reader), MKT-20302.3 (limits)
- **What it does:** Says when an item brings a sound, and never plays it before the reader asks.
- **Rules and edge cases:**
  - 1. An item that brings a sound says so before the install and the app never plays it during the install.
  - 2. The app never plays an item's sound on the item's page and never plays it on the app's own screens.
  - 3. The app never downloads a sound over a metered connection without the reader asking.
  - 4. A sound the item brings plays at the app's own volume and the app never sets its own level for it.
  - 5. Taking the item out removes the sound and the app never leaves it behind.
  - 6. The app never uses an item's sound for a notification.
  - 7. The app never counts how often a sound was played, on the rule in MKT-4700.
- **Data:** the item's own files.
- **API and events:** none.
- **UI:** the item page; states: sound brought, none.
- **Repo placement:** `packages/core/src/plugin.ts` for the manifest; `packages/core/src/plugin-loader.ts` for the install.
- **Dependencies:** MKT-20300.
- **Acceptance:**
  - [ ] Stated before install.
  - [ ] Never played unasked.
  - [ ] Removed with the item.
  - [ ] App volume used.
  - [ ] No play count.
- **Test plan:** unit (sound install and removal), manual script (install an item that brings a sound).
- **Sources:** our design.
- **Baseline:** no rule covers an item that brings a sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20303 An item that brings more than the reader expected

- **Parent / sub-features:** child of MKT-20300, children MKT-20303.1 (the size), MKT-20303.2 (the reader), MKT-20303.3 (limits)
- **What it does:** Says an item's size before the install, and never installs more than the reader agreed to.
- **Rules and edge cases:**
  - 1. The item's page says how much room it takes and the app never leaves the size out.
  - 2. The app never installs more than the item's own manifest names, on the rule in MKT-20300.
  - 3. An item over the app's own size limit is refused before the install, on the rule in MKT-4501.
  - 4. The app never splits an item into parts to get past a limit, on the rule in MKT-4503.
  - 5. The app never shows a size in a unit the reader cannot read and never uses a different unit from the rest of the app.
  - 6. The app never says an item is small because it downloads quickly.
  - 7. The app never takes room from another item to fit this one in.
- **Data:** the item's own manifest and size.
- **API and events:** none.
- **UI:** the item page; states: size shown, refused.
- **Repo placement:** `packages/core/src/plugin.ts` for the manifest and size.
- **Dependencies:** MKT-20300.
- **Acceptance:**
  - [ ] Size stated.
  - [ ] Only the manifest installed.
  - [ ] Over-limit refused.
  - [ ] No splitting.
  - [ ] One unit used.
- **Test plan:** unit (size check), manual script (open an item near the size limit).
- **Sources:** our design.
- **Baseline:** no rule covers an item's size at the install at commit 37105ab; the manifest is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** The figure follows the reader's own digits.

### MKT-20304 What an item never brings

- **Parent / sub-features:** child of MKT-20300, children MKT-20304.1 (the limits), MKT-20304.2 (the reader), MKT-20304.3 (limits)
- **What it does:** Keeps an item from bringing anything the app's own rules do not allow, whatever its manifest says.
- **Rules and edge cases:**
  - 1. An item never brings a file that runs on its own outside the app's own screens.
  - 2. An item never brings a change to the app's own settings or to the reader's account.
  - 3. An item never brings a second item and never installs one on its own.
  - 4. An item never brings a file that reads the reader's own records, on the rule in MKT-4700.
  - 5. An item never brings anything that spends money or credits.
  - 6. An item never brings a file that sends anything to its publisher, on the rule in MKT-1300.
  - 7. An item that needs any of these is refused and the app says so in one line, on the rule in MKT-706.
- **Data:** the item's own manifest.
- **API and events:** none.
- **UI:** the item page; states: allowed, refused.
- **Repo placement:** `packages/core/src/plugin.ts` for the manifest; `packages/core/src/plugin-loader.ts` for the install.
- **Dependencies:** MKT-20300.
- **Acceptance:**
  - [ ] Nothing runs outside the app.
  - [ ] No settings change.
  - [ ] No second item.
  - [ ] Nothing spends money.
  - [ ] Refusal stated once.
- **Test plan:** unit (manifest rules), manual script (try an item whose manifest names a script).
- **Sources:** our design.
- **Baseline:** no rule covers what an item may not bring at commit 37105ab; the manifest is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.
