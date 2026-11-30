# 07.169 Design marketplace: an item a reader opens twice in one day

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The item page in two tabs is MKT-15000 and the item's last update is MKT-6400. Item reads go through `packages/db/src/repos/online.ts`.

### MKT-16900 An item a reader opens twice in one day

- **Parent / sub-features:** child of MKT-15000, children MKT-16900.1 (the second open), MKT-16900.2 (the page), MKT-16900.3 (limits)
- **What it does:** Keeps a second visit to an item from counting as a new reader or a new visit.
- **Rules and edge cases:**
  - 1. A second open on one day shows the item's current facts and the app never shows the ones from the first open.
  - 2. The app never counts the second open as a new visit or a new reader, on the rule in MKT-4700.
  - 3. The app keeps the reader's install state and their saved state as they are.
  - 4. The app never shows a line about a second visit.
  - 5. The app keeps the reader's place on the page between the two opens only if they go back to it in the same session, on the rule in MKT-15002.
  - 6. The app never tells the publisher that one reader opened the item twice.
  - 7. The app keeps the item's own count of people who installed it, on the rule in MKT-13201.
- **Data:** none stored per visit.
- **API and events:** GET `/api/marketplace/items/:id`.
- **UI:** the item page; states: first open, second open.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15000, MKT-4700, MKT-13201.
- **Acceptance:**
  - [ ] Current facts shown.
  - [ ] Not counted as a new visit.
  - [ ] Install and saved state kept.
  - [ ] No line shown.
  - [ ] Publisher not told.
- **Test plan:** unit (two opens), manual script (open an item twice in a day).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds items at commit 37105ab and no rule covers two opens in a day.
- **Arabic and RTL:** Direction independent.

### MKT-16901 An item that changed between the two opens

- **Parent / sub-features:** child of MKT-16900, children MKT-16901.1 (the change), MKT-16901.2 (the reader), MKT-16901.3 (limits)
- **What it does:** Keeps a reader's second visit honest when the item changed in between.
- **Rules and edge cases:**
  - 1. An item updated between two opens shows its new version at the second open and the app never shows the old one.
  - 2. The app shows the item's own update mark and the app never shows a notice about what changed, on the rule in MKT-6400.
  - 3. The app keeps the reader's install state and shows that an update is available, on the rule in MKT-7400.
  - 4. The app never tells the reader what changed in a message.
  - 5. The app never counts the second open as an update for the reader.
  - 6. The app never keeps the old screenshots for a comparison.
  - 7. The app keeps the reader's note on their saved item unchanged, on the rule in MKT-14200.
- **Data:** items.updated_at.
- **API and events:** none.
- **UI:** the item page; states: unchanged, updated.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16900, MKT-6400, MKT-7400.
- **Acceptance:**
  - [ ] New version shown.
  - [ ] Update mark shown.
  - [ ] Install state right.
  - [ ] No message sent.
  - [ ] Note unchanged.
- **Test plan:** unit (update between opens), manual script (open an item, update it, open it again).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a change between two opens at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16902 An item opened twice on two devices

- **Parent / sub-features:** child of MKT-16900, children MKT-16902.1 (the devices), MKT-16902.2 (the counts), MKT-16902.3 (limits)
- **What it does:** Keeps one reader's two devices from counting as two readers.
- **Rules and edge cases:**
  - 1. An item opened on two devices by one reader counts as one reader and the app never counts two, on the rule in MKT-13000.
  - 2. The app keeps the reader's install state the same on both devices.
  - 3. The app never shows one device's saved list on the other, on the rule in MKT-9500.
  - 4. The app never counts a second device's open as a visit for the publisher.
  - 5. The app never shows a line about another device.
  - 6. The app keeps the item's install count right when the reader installs on one device only, on the rule in MKT-16002.
  - 7. The app keeps the reader's own place on the page on each device.
- **Data:** item_installs keyed by reader.
- **API and events:** the item read uses the signed-in reader.
- **UI:** the item page on two devices; states: opened here and there.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16900, MKT-13000, MKT-16002.
- **Acceptance:**
  - [ ] Counted once per reader.
  - [ ] Install state same.
  - [ ] Saved lists separate.
  - [ ] No line shown.
  - [ ] Places kept.
- **Test plan:** unit (two devices), manual script (open an item on two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two opens on two devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16903 An item opened twice after it was withdrawn

- **Parent / sub-features:** child of MKT-16900, children MKT-16903.1 (the withdrawal), MKT-16903.2 (the page), MKT-16903.3 (limits)
- **What it does:** Keeps a reader's second open of a withdrawn item from showing it as available.
- **Rules and edge cases:**
  - 1. An item withdrawn between two opens shows as no longer available at the second open and the app never shows it as available, on the rule in MKT-5800.
  - 2. The app keeps the reader's saved row and their note, on the rule in MKT-9500.
  - 3. The app keeps the item installed if it was and the app never removes it, on the rule in MKT-11100.
  - 4. The app never offers the install button for a withdrawn item.
  - 5. The app never shows a line about the withdrawal on the item page beyond the one line, on the rule in MKT-16900.
  - 6. The app never shows the item's screenshots after a withdrawal, on the rule in MKT-9900.
  - 7. The app never counts the second open as a visit.
- **Data:** items.status read at each open.
- **API and events:** none.
- **UI:** the item page; states: available, withdrawn.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16900, MKT-5800, MKT-9900.
- **Acceptance:**
  - [ ] Shown as unavailable.
  - [ ] Saved row kept.
  - [ ] Install kept.
  - [ ] No install button.
  - [ ] Not counted.
- **Test plan:** unit (withdrawal between opens), manual script (open an item, withdraw it, open it again).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a withdrawal between two opens at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16904 What a second open never does

- **Parent / sub-features:** child of MKT-16900, children MKT-16904.1 (no count), MKT-16904.2 (no report), MKT-16904.3 (limits)
- **What it does:** Keeps a second open from raising a count, telling a publisher or adding the item anywhere.
- **Rules and edge cases:**
  - 1. A second open never raises an item's install count or its rating, on the rule in MKT-13201.
  - 2. The app never adds the item to the reader's saved list or their installed list for an open.
  - 3. The app never reports a second open and never counts visits per reader.
  - 4. The app never tells a publisher which reader opened their item twice.
  - 5. The app never shows the item in the reader's history as a new item.
  - 6. The app never counts an open as interest for ranking, on the rule in MKT-9400.
  - 7. The help states in one sentence that opening an item does not install it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16900, MKT-13201, MKT-9400.
- **Acceptance:**
  - [ ] Counts unchanged.
  - [ ] Nothing added.
  - [ ] Nothing reported.
  - [ ] Publisher not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open an item twice and read its count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a second open may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
