# 07.128 Design marketplace: a saved item that changed

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Saved items are MKT-8000, a rename is MKT-11700 and a takedown is MKT-7200. Nothing tells a user that a saved listing changed.

### MKT-12800 A saved listing whose name changed

- **Parent / sub-features:** child of MKT-8000, children MKT-12800.1 (the saved row), MKT-12800.2 (the listing), MKT-12800.3 (limits)
- **What it does:** Keeps a saved row's own name while the listing behind it carries a new one.
- **Rules and edge cases:**
  - 1. A saved row keeps the name it was saved under and the app never renames it, on the rule in MKT-11700.
  - 2. Opening the saved row shows the listing's own new name and the app never shows the old one there.
  - 3. The app never shows two names in one saved row.
  - 4. The app never marks the row as changed and never shows a dot or a mark.
  - 5. A user who saves the listing again keeps the row they had and the app never adds a second.
  - 6. The app never tells the user that a name changed.
  - 7. The app never counts saved items whose listing changed.
- **Data:** saved items, listings.
- **API and events:** none.
- **UI:** the saved items list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-8000.
- **Acceptance:**
  - [ ] Saved name kept.
  - [ ] New name on the listing.
  - [ ] One name per row.
  - [ ] No change mark.
  - [ ] No message.
- **Test plan:** unit (saved row after a rename), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved items list exists at commit 37105ab; `communityItemSchema` in `packages/core/src/online/index.ts` carries no saved state.
- **Arabic and RTL:** Each name follows its own direction.

### MKT-12801 A saved listing that was taken down

- **Parent / sub-features:** child of MKT-12800, children MKT-12801.1 (the row), MKT-12801.2 (the words), MKT-12801.3 (limits)
- **What it does:** Keeps a saved row readable when the listing behind it is gone.
- **Rules and edge cases:**
  - 1. A saved row whose listing is gone stays in the list and opens one line in the app's own words.
  - 2. The app never removes the row and never hides it.
  - 3. The app never says the listing was taken down and never gives a reason, on the rule in MKT-7200.
  - 4. The app never shows the listing's old words in the row.
  - 5. The app never turns the row into a link and never opens another listing for it.
  - 6. The app never offers to find a similar design.
  - 7. The app never counts saved rows whose listing is gone.
- **Data:** saved items, listings.
- **API and events:** none.
- **UI:** the saved items list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12800.
- **Acceptance:**
  - [ ] Row kept.
  - [ ] One line, app's words.
  - [ ] No reason given.
  - [ ] No similar design offered.
  - [ ] No counts.
- **Test plan:** unit (saved row after a takedown), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved items list exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-12802 A saved listing that now needs a newer app

- **Parent / sub-features:** child of MKT-12800, children MKT-12802.1 (the row), MKT-12802.2 (the listing), MKT-12802.3 (limits)
- **What it does:** Keeps a saved row from promising an install the app cannot make.
- **Rules and edge cases:**
  - 1. A saved row whose listing now needs a newer app opens the listing's own version line, on the rule in MKT-11000.
  - 2. The row keeps its own name and the app never shows the version line in the row.
  - 3. The app never marks the row as unavailable.
  - 4. The app never removes the row for the version.
  - 5. The app never offers an install from the saved row.
  - 6. The app never tells the user to update, on the rule in MKT-11003.
  - 7. The app never counts saved rows held back by a version.
- **Data:** saved items, listings.
- **API and events:** none.
- **UI:** the saved items list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12800.
- **Acceptance:**
  - [ ] Version line on the listing.
  - [ ] Row name kept.
  - [ ] Not marked unavailable.
  - [ ] No install from the row.
  - [ ] No update advice.
- **Test plan:** unit (saved row for a listing needing a newer app).
- **Sources:** our design.
- **Baseline:** `[ ]` no saved items list exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12803 A saved listing that is installed

- **Parent / sub-features:** child of MKT-12800, children MKT-12803.1 (the row), MKT-12803.2 (the list), MKT-12803.3 (limits)
- **What it does:** Keeps a saved row and an installed design from reading as the same thing.
- **Rules and edge cases:**
  - 1. A saved listing that is also installed keeps its saved row and the app never merges it with the installed list.
  - 2. The saved row shows no install state and the app never marks it as installed.
  - 3. Removing the design leaves the saved row as it was, on the rule in MKT-11100.
  - 4. Installing from the listing again leaves one copy, on the rule in MKT-11702.
  - 5. The app never shows an installed design in the saved list unless the user saved it.
  - 6. The app never counts saved listings that are installed.
  - 7. The app never asks the user to remove a saved row when a design is installed.
- **Data:** saved items, installed designs.
- **API and events:** none.
- **UI:** the saved items list.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12800.
- **Acceptance:**
  - [ ] Row kept.
  - [ ] No install state shown.
  - [ ] Removal leaves the row.
  - [ ] One installed copy.
  - [ ] Nothing asked.
- **Test plan:** unit (saved and installed), check both lists.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved items list exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12804 What a saved item never does

- **Parent / sub-features:** child of MKT-12800, children MKT-12804.1 (no notice), MKT-12804.2 (no counts), MKT-12804.3 (limits)
- **What it does:** Keeps a saved item a private list and not a channel the app writes to.
- **Rules and edge cases:**
  - 1. The app never sends a message about a saved listing changing.
  - 2. The app never shows a saved item on the marketplace's front page.
  - 3. The app never counts saved items and never shows a total.
  - 4. The app never sends a saved item's name anywhere.
  - 5. The app never keeps a saved item in the user's own settings.
  - 6. The app never shows a saved item to a reader of a shared page.
  - 7. The help states in one sentence that a saved item is a listing a user keeps for later.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12800.
- **Acceptance:**
  - [ ] No messages.
  - [ ] Not on the front page.
  - [ ] No counts.
  - [ ] Nothing sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no notice path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved items list exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
