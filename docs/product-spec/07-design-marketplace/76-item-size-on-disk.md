# 07.76 Design marketplace: how much room an item takes

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the plugin loader. Everything below is our design unless a Sources line says otherwise. Install is MKT-5500s and the installed list is MKT-5600; this covers the space an item needs.

### MKT-7600 The size stated before install

- **Parent / sub-features:** child of MKT-5500, children MKT-7600.1 (size), MKT-7600.2 (what counts), MKT-7600.3 (limits)
- **What it does:** Tells a reader what an item will cost in room before they install it, since the device is theirs.
- **Rules and edge cases:**
  - 1. The item page states the download size and the size once installed, both as plain numbers.
  - 2. The installed size counts the item's files and its audio, and never counts the reader's settings.
  - 3. The stated size is the size of the version offered, and it is not an estimate from an older version.
  - 4. The page never states a size in a rounded form that hides a factor of ten.
  - 5. A test asserts both sizes are shown.
  - 6. A test asserts the installed size counts audio.
  - 7. A test asserts the size matches the offered version.
- **Data:** item files.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page, publish.
- **Dependencies:** MKT-5500.
- **Acceptance:**
  - [ ] Download and installed size.
  - [ ] Audio counted.
  - [ ] Current version only.
  - [ ] No misleading rounding.
- **Test plan:** unit (size calc), integration (page).
- **Sources:** our design.
- **Baseline:** `[ ]` no size shown.
- **Arabic and RTL:** Sizes use locale units and digits.

### MKT-7601 Installing when the device is short of room

- **Parent / sub-features:** child of MKT-7600, children MKT-7601.1 (check), MKT-7601.2 (message), MKT-7601.3 (limits)
- **What it does:** Stops an install that cannot fit rather than leaving half an item behind.
- **Rules and edge cases:**
  - 1. The app checks the free room before an install and refuses when the item will not fit.
  - 2. The message states the room needed and the room free, both as plain numbers.
  - 3. A refused install leaves nothing behind, and no partial files stay on the device.
  - 4. The app never deletes another item to make room.
  - 5. A test asserts a refusal when room is short.
  - 6. A test asserts nothing is left behind.
  - 7. A test asserts no other item is deleted.
- **Data:** free room, item size.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-7600.
- **Acceptance:**
  - [ ] Room checked.
  - [ ] Both numbers stated.
  - [ ] Nothing left behind.
  - [ ] No eviction.
- **Test plan:** unit (check), integration (short room).
- **Sources:** our design.
- **Baseline:** `[ ]` no room check.
- **Arabic and RTL:** Numbers use locale digits.

### MKT-7602 What is counted in an item's size

- **Parent / sub-features:** child of MKT-7600, children MKT-7602.1 (files), MKT-7602.2 (not counted), MKT-7602.3 (limits)
- **What it does:** Keeps the size number honest about what it includes.
- **Rules and edge cases:**
  - 1. The size counts the item's own files, including its audio, and nothing else.
  - 2. It never counts the app, another item, the reader's records or the reader's notes.
  - 3. It never counts a temporary copy made during install, since that copy is removed when the install finishes.
  - 4. The installed list states each item's size on its row, and no total across items is shown.
  - 5. A test asserts the size excludes the app and records.
  - 6. A test asserts no total row exists.
  - 7. A test asserts the temporary copy is removed.
- **Data:** item files.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-7600.
- **Acceptance:**
  - [ ] Item files only.
  - [ ] No app or record size.
  - [ ] Per item size on rows.
  - [ ] No total.
- **Test plan:** unit (calc), integration (install).
- **Sources:** our design.
- **Baseline:** `[ ]` size scope unstated.
- **Arabic and RTL:** Sizes use locale units.

### MKT-7603 A publisher replacing an item's files

- **Parent / sub-features:** child of MKT-7600, children MKT-7603.1 (size change), MKT-7603.2 (stated), MKT-7603.3 (limits)
- **What it does:** Keeps a size change from surprising a reader mid install.
- **Rules and edge cases:**
  - 1. A new version may be larger or smaller, and the page states the new size with the version.
  - 2. An install already running finishes on the version it started, and the new size does not interrupt it.
  - 3. A reader who installs later sees the new size before they start.
  - 4. The app never silently installs a version larger than the one whose size was shown.
  - 5. A test asserts the running install finishes.
  - 6. A test asserts the new size is shown with the version.
  - 7. A test asserts no larger version installs unannounced.
- **Data:** item version, size.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-7600.
- **Acceptance:**
  - [ ] New size stated.
  - [ ] Running install finishes.
  - [ ] Size shown before start.
  - [ ] Never unannounced.
- **Test plan:** unit (version pin), integration (mid install change).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a size change.
- **Arabic and RTL:** Sizes use locale units.

### MKT-7604 What the size number does not promise

- **Parent / sub-features:** child of MKT-7600, children MKT-7604.1 (no estimate), MKT-7604.2 (wording), MKT-7604.3 (limits)
- **What it does:** Keeps the app from guessing at room or nagging about it.
- **Rules and edge cases:**
  - 1. The app never states a size it did not measure, and no number is an estimate or an average.
  - 2. No copy warns that storage is low, full or nearly full.
  - 3. No copy offers to free space, clean up or manage storage.
  - 4. The help states that the item page shows the size before install, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no estimate path exists.
  - 7. A test asserts no storage warning string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7600.
- **Acceptance:**
  - [ ] No estimates.
  - [ ] No low storage warning.
  - [ ] No cleanup offer.
  - [ ] Size shown, stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
