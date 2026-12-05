# 07.146 Design marketplace: a listing with no description

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing with a long description is MKT-12100 and an item with no screenshot is MKT-9600. Items are shaped by `communityItemSchema` in `packages/core/src/online/index.ts`.

### MKT-14600 An item a publisher lists with no description

- **Parent / sub-features:** child of MKT-9000, children MKT-14600.1 (the listing), MKT-14600.2 (the page), MKT-14600.3 (limits)
- **What it does:** Lets a publisher list an item without writing a description, and keeps the page readable when they do.
- **Rules and edge cases:**
  - 1. A publisher lists an item with no description and the app never refuses the listing for that reason.
  - 2. The item's page shows its name, its screenshot and its install control and the app never shows an empty text area.
  - 3. The app never writes a description for the publisher and never takes one from the item's blocks.
  - 4. The app never shows a line asking the publisher to add a description after listing.
  - 5. The app keeps the empty description as empty and never fills it on a later open.
  - 6. A user can install an item with no description and the app never hides the install control.
  - 7. The app never shows a line about a missing description on the item's page.
- **Data:** items.description (text, nullable), migration 040.
- **API and events:** POST `/api/marketplace/items` accepts an item with no description.
- **UI:** the item's page; states: description set, no description.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`, web page for the item (path unknown at 37105ab).
- **Dependencies:** MKT-9000, MKT-9100, MKT-9600.
- **Acceptance:**
  - [ ] Listing accepted.
  - [ ] No empty text area.
  - [ ] Nothing written for the publisher.
  - [ ] Install still offered.
  - [ ] Nothing filled later.
- **Test plan:** unit (item with no description), handler test (list without a description), manual script (open an item with no description).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a description at commit 37105ab and no rule covers an item without one.
- **Arabic and RTL:** The item's name and its install control follow the page's direction with no gap where the description would be.

### MKT-14601 A description that is only spaces

- **Parent / sub-features:** child of MKT-14600, children MKT-14601.1 (the check), MKT-14601.2 (the words), MKT-14601.3 (limits)
- **What it does:** Keeps a description of spaces from reading as a description on the item's page.
- **Rules and edge cases:**
  - 1. A description of only spaces reads as no description and the app never shows an empty paragraph.
  - 2. The app never trims the spaces the publisher typed inside a real description.
  - 3. A description of one word shows as it is and the app never pads it.
  - 4. The app never shows a line about a description being short.
  - 5. The app keeps the publisher's text as typed and the app never rewrites a line break.
  - 6. A description that is only spaces counts as empty in a search and the app never matches on it, on the rule in MKT-9400.
  - 7. The app never shows a line after a description is saved.
- **Data:** items.description stored as typed; emptiness checked on read.
- **API and events:** PATCH `/api/marketplace/items/:id` accepts the text.
- **UI:** the item's page; states: real description, spaces only.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14600, MKT-9400.
- **Acceptance:**
  - [ ] Spaces only reads empty.
  - [ ] Inner spaces kept.
  - [ ] Line breaks kept.
  - [ ] Not matched in search.
  - [ ] No line shown.
- **Test plan:** unit (emptiness check), manual script (save a description of spaces).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a description of spaces at commit 37105ab.
- **Arabic and RTL:** A description keeps the publisher's own direction and the app never reorders a mixed line.

### MKT-14602 An item with no description in a search result

- **Parent / sub-features:** child of MKT-14600, children MKT-14602.1 (the row), MKT-14602.2 (the words), MKT-14602.3 (limits)
- **What it does:** Keeps a search result readable when the item has no description to show under its name.
- **Rules and edge cases:**
  - 1. A search result for an item with no description shows the name and the screenshot and the app never shows an empty line under the name.
  - 2. The app never fills the line with the publisher's name as if it were a description.
  - 3. The app never shortens a result row because the description is missing and keeps the rows the same height.
  - 4. The app never drops the item from the results for having no description.
  - 5. The app never shows a line about a missing description in the results.
  - 6. A result with a description shows its first two lines and the app never shows the whole text.
  - 7. The app never counts items without a description.
- **Data:** none.
- **API and events:** GET `/api/marketplace/search` returns items with or without a description.
- **UI:** search results; states: with a description, without.
- **Repo placement:** core marketplace module, web page for search (path unknown).
- **Dependencies:** MKT-14600, MKT-9400.
- **Acceptance:**
  - [ ] No empty line.
  - [ ] Publisher name not used as text.
  - [ ] Row heights equal.
  - [ ] Item still in results.
  - [ ] Two lines at most.
- **Test plan:** unit (result row), visual check of a mixed result list, manual script (search a category with mixed items).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a result without a description at commit 37105ab.
- **Arabic and RTL:** The row follows the page's direction and the app never leaves a gap on the row's own side.

### MKT-14603 A description added after the item was installed

- **Parent / sub-features:** child of MKT-14600, children MKT-14603.1 (the add), MKT-14603.2 (the page), MKT-14603.3 (limits)
- **What it does:** Keeps an installed item unchanged when its publisher adds a description later.
- **Rules and edge cases:**
  - 1. A description added after an install changes nothing on the pages that hold the item and the app never re-lays them out.
  - 2. The app never shows the new description inside a page.
  - 3. The app never asks the user to read the new description.
  - 4. The app shows the new description on the item's own page the next time the user opens it.
  - 5. The app never counts a description change as a new version, on the rule in MKT-14402.
  - 6. The app never sends a message about a description.
  - 7. The app never shows a line about a description being added.
- **Data:** items.description read at the item's page only.
- **API and events:** none.
- **UI:** the item's page and the pages holding it; states: description added, page unchanged.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-14600, MKT-14402.
- **Acceptance:**
  - [ ] Pages unchanged.
  - [ ] Nothing asked of the user.
  - [ ] Description shown on the item page.
  - [ ] Not a new version.
  - [ ] No message.
- **Test plan:** unit (description after install), manual script (install an item, add a description, open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a description added later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14604 What a missing description never changes

- **Parent / sub-features:** child of MKT-14600, children MKT-14604.1 (no ranking), MKT-14604.2 (no report), MKT-14604.3 (limits)
- **What it does:** Keeps an item without a description from being pushed down, flagged or written about.
- **Rules and edge cases:**
  - 1. The app never lowers an item in a search or a category because it has no description.
  - 2. The app never marks an item as incomplete and never shows a badge for one.
  - 3. The app never hides an item from the front page for having no description, on the rule in MKT-9400.
  - 4. The app never reports a missing description to anyone.
  - 5. The app never asks the publisher about it in a message.
  - 6. The app never counts items without a description.
  - 7. The help states in one sentence that a description is optional.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14600, MKT-9400.
- **Acceptance:**
  - [ ] No ranking change.
  - [ ] No badge.
  - [ ] Still on the front page.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the search order ignores the description, manual script (list an item with no description).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a missing description at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
