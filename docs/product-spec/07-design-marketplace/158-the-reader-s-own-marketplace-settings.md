# 07.158 Design marketplace: the reader's own marketplace settings

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The order of search results is MKT-9400 and the installed list's sort is MKT-7700. Settings are read through `packages/db/src/repos/online.ts`.

### MKT-15800 The reader's own marketplace settings

- **Parent / sub-features:** child of MKT-9400, children MKT-15800.1 (the settings), MKT-15800.2 (the reader), MKT-15800.3 (limits)
- **What it does:** Lets a reader set how the marketplace sorts and what it shows them, and keeps that choice.
- **Rules and edge cases:**
  - 1. A reader's own settings change only their own view and the app never changes another reader's.
  - 2. The app keeps the reader's choices on their account and the app never resets them on a new device, on the rule in MKT-12400.
  - 3. The app never shows a setting the app cannot keep.
  - 4. The app never counts a settings change.
  - 5. The app shows the reader's choice on every marketplace page and the app never applies it to one page only.
  - 6. The app never changes a setting on the reader's behalf.
  - 7. The app keeps the reader's saved items and their notes whatever the settings say, on the rule in MKT-9500.
- **Data:** marketplace_prefs per reader, migration 040.
- **API and events:** PATCH `/api/marketplace/prefs`.
- **UI:** the marketplace settings screen; states: default, changed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-9400, MKT-7700, MKT-9500.
- **Acceptance:**
  - [ ] Own view only.
  - [ ] Kept on the account.
  - [ ] Applied on every page.
  - [ ] Nothing counted.
  - [ ] Saved items untouched.
- **Test plan:** unit (settings per reader), manual script (change a setting and open another marketplace page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds no reader preferences at commit 37105ab.
- **Arabic and RTL:** The settings screen follows the app's direction and the app never reorders the options for a language.

### MKT-15801 A setting the reader turns back to the default

- **Parent / sub-features:** child of MKT-15800, children MKT-15801.1 (the reset), MKT-15801.2 (the pages), MKT-15801.3 (limits)
- **What it does:** Puts the marketplace back as it was for a reader who undoes a setting.
- **Rules and edge cases:**
  - 1. Turning a setting back to its default shows the marketplace as a new reader sees it and the app never keeps the old choice.
  - 2. The app keeps the reader's saved items, their notes and their installed list through the reset.
  - 3. The app never resets a setting the reader did not touch.
  - 4. The app never asks the reader to confirm a reset.
  - 5. The app never shows a line after a reset.
  - 6. The app keeps the reader's place on the page they were on and the app never sends them to the front page.
  - 7. The app never counts a reset as a settings change.
- **Data:** marketplace_prefs row removed or set to its default.
- **API and events:** PATCH `/api/marketplace/prefs` with the default value.
- **UI:** the marketplace settings screen; states: changed, default.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15800, MKT-9500.
- **Acceptance:**
  - [ ] Default view back.
  - [ ] Saved items kept.
  - [ ] Only that setting reset.
  - [ ] No question asked.
  - [ ] Place kept.
- **Test plan:** unit (reset a setting), manual script (change a setting, reset it, open the results).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers resetting a setting at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15802 A setting that hides a kind of item

- **Parent / sub-features:** child of MKT-15800, children MKT-15802.1 (the hide), MKT-15802.2 (the results), MKT-15802.3 (limits)
- **What it does:** Keeps a hidden kind of item out of the reader's view without taking it out of the marketplace.
- **Rules and edge cases:**
  - 1. A kind of item the reader hides stays out of their results and the app never shows it in a search.
  - 2. The app keeps those items in the marketplace for everyone else and the app never withdraws them, on the rule in MKT-9900.
  - 3. The app never removes a saved item of a hidden kind from the reader's list, on the rule in MKT-13700.
  - 4. The app never tells a publisher that a reader hid their kind of item.
  - 5. The app never shows a line about a hidden kind.
  - 6. The app never counts how many items a reader hides.
  - 7. The app shows the reader's own choice in the settings and the app never hides the setting after it is used.
- **Data:** marketplace_prefs.hiddenKinds.
- **API and events:** PATCH `/api/marketplace/prefs` with `hiddenKinds`.
- **UI:** the settings screen and the results; states: hidden kind, shown kind.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15800, MKT-9900, MKT-13700.
- **Acceptance:**
  - [ ] Kind hidden from results.
  - [ ] Still listed for others.
  - [ ] Saved item kept.
  - [ ] Publisher not told.
  - [ ] Nothing counted.
- **Test plan:** unit (hidden kind filter), manual script (hide a kind and search).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers hiding a kind of item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15803 Settings on a shared device

- **Parent / sub-features:** child of MKT-15800, children MKT-15803.1 (the device), MKT-15803.2 (the accounts), MKT-15803.3 (limits)
- **What it does:** Keeps one reader's marketplace settings off another reader's screen on the same device.
- **Rules and edge cases:**
  - 1. Two readers on one device keep their own settings and the app never shows one's choice to the other, on the rule in MKT-15003.
  - 2. The app never stores a setting on the device alone and never applies it to another account.
  - 3. The app shows the signed-in reader's settings at once and the app never shows the default while they load without a mark.
  - 4. The app never copies one reader's settings to another on sign-in.
  - 5. The app never tells a reader that another account changed a setting.
  - 6. The app keeps each reader's hidden kinds apart.
  - 7. The app never shows a line about another account.
- **Data:** marketplace_prefs keyed by reader.
- **API and events:** the settings read uses the signed-in reader.
- **UI:** the settings screen; states: reader one, reader two.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15800, MKT-15003.
- **Acceptance:**
  - [ ] Settings per reader.
  - [ ] Nothing stored on the device alone.
  - [ ] Signed-in settings shown.
  - [ ] Nothing copied.
  - [ ] Hidden kinds separate.
- **Test plan:** unit (two readers), manual script (change settings, switch accounts).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers settings on a shared device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15804 What a setting never does

- **Parent / sub-features:** child of MKT-15800, children MKT-15804.1 (no effect on others), MKT-15804.2 (no report), MKT-15804.3 (limits)
- **What it does:** Keeps one reader's settings from reaching a publisher, a count or another reader.
- **Rules and edge cases:**
  - 1. A setting never changes what a publisher sees about their own items.
  - 2. The app never changes an item's install count or its rating for a reader's setting, on the rule in MKT-13201.
  - 3. The app never reports a reader's settings and never counts settings changes.
  - 4. The app never tells a publisher that readers hide their kind of item.
  - 5. The app never makes an item harder to find for everyone because one reader hid it.
  - 6. The app never shows a line suggesting the reader change a setting.
  - 7. The help states in one sentence that marketplace settings apply to one reader's own view.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15800, MKT-13201.
- **Acceptance:**
  - [ ] Publisher view unchanged.
  - [ ] Counts unchanged.
  - [ ] Nothing reported.
  - [ ] Others unaffected.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (change settings and read an item's count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a setting may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
