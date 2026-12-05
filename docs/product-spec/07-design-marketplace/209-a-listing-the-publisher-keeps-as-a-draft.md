# 07.209 Design marketplace: a listing the publisher keeps as a draft

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own record is described in `packages/core/src/plugin.ts`, a description says what the item does in MKT-5000, and withdrawing a published item is MKT-9900.

### MKT-20900 A listing the publisher keeps as a draft

- **Parent / sub-features:** child of MKT-5000, children MKT-20900.1 (the draft), MKT-20900.2 (the publisher), MKT-20900.3 (limits)
- **What it does:** Lets a publisher work on a listing before anyone can see it, and never shows a reader a listing that is not finished.
- **Rules and edge cases:**
  - 1. A draft is visible only to the publisher account that holds it and the app never shows it to a reader, on the rule in MKT-20901.
  - 2. The app never puts a draft in a category, a search result, or a publisher's own public page, on the rule in MKT-20903.
  - 3. A draft keeps the words the publisher typed and the app never publishes it on its own.
  - 4. The app never counts a draft as an item and never shows it in the count of a publisher's items.
  - 5. A draft the publisher publishes becomes a listing and the app never asks them to type it again.
  - 6. The app never shows a draft to a reader who follows the publisher, on the rule in MKT-16700.
  - 7. The app never sends a draft anywhere and never stores a copy of it outside the publisher's own account.
- **Data:** the listing's own draft text and its published state.
- **API and events:** none.
- **UI:** the publisher's own page; states: draft, published.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-5000.
- **Acceptance:**
  - [ ] Only the publisher sees it.
  - [ ] Not in search or a category.
  - [ ] Not counted.
  - [ ] Publish keeps the words.
  - [ ] Nothing sent.
- **Test plan:** unit (draft hidden from readers), manual script (save a draft and search for its name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's record at commit 37105ab and no rule covers a draft.
- **Arabic and RTL:** The draft's own text keeps the direction the publisher typed it in.

### MKT-20901 A draft that a reader can reach by a link

- **Parent / sub-features:** child of MKT-20900, children MKT-20901.1 (the link), MKT-20901.2 (the reader), MKT-20901.3 (limits)
- **What it does:** Shows a reader nothing useful when a draft's link reaches them, and never shows the draft itself.
- **Rules and edge cases:**
  - 1. A link to a draft shows one line that says the item is not available and the app never shows the draft's words, on the rule in MKT-20900.
  - 2. The app never shows the draft's own name or its publisher's name on that line.
  - 3. The app never sends the reader to the publisher's page instead, on the rule in MKT-20502.
  - 4. The app never counts a link to a draft as a reading of an item.
  - 5. A link the publisher shares by mistake can be made useless and the app never asks the reader to do anything.
  - 6. The app never shows a reader a draft in a preview of the link.
  - 7. The line follows the reader's own language.
- **Data:** the listing's own published state.
- **API and events:** none.
- **UI:** the item page; states: not available.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20900.
- **Acceptance:**
  - [ ] One line.
  - [ ] No draft words.
  - [ ] No redirect.
  - [ ] Nothing previewed.
  - [ ] Nothing counted.
- **Test plan:** unit (draft link), manual script (open the link of a listing still in draft).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a draft at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### MKT-20902 A draft the publisher deletes

- **Parent / sub-features:** child of MKT-20900, children MKT-20902.1 (the delete), MKT-20902.2 (the publisher), MKT-20902.3 (limits)
- **What it does:** Removes a draft with nothing left behind, and never touches an item that was already published from it.
- **Rules and edge cases:**
  - 1. A deleted draft is gone and the app never keeps it in the publisher's own list, on the rule in MKT-20900.
  - 2. The app never removes a published listing because a draft beside it was deleted.
  - 3. The app never tells a reader about a deleted draft.
  - 4. A publisher who deletes a draft sees no confirmation and the app never asks twice.
  - 5. The app never counts a deleted draft in the publisher's own count of items, on the rule in MKT-20903.
  - 6. A draft deleted while the publisher is editing it in another window leaves that window as it was and the app never saves it back.
  - 7. The app never frees a name a published item holds when a draft of the same name is deleted, on the rule in MKT-19402.
- **Data:** the listing's own draft.
- **API and events:** none.
- **UI:** the publisher's own page; states: draft gone.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20900.
- **Acceptance:**
  - [ ] Draft gone.
  - [ ] Published item kept.
  - [ ] Nothing told.
  - [ ] Not counted.
  - [ ] Other window not saved.
- **Test plan:** unit (draft deleted), manual script (delete a draft and read the publisher's page).
- **Sources:** our design.
- **Baseline:** no rule covers deleting a draft at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20903 A draft and the publisher's own page

- **Parent / sub-features:** child of MKT-20900, children MKT-20903.1 (the page), MKT-20903.2 (the publisher), MKT-20903.3 (limits)
- **What it does:** Keeps drafts in a part of the publisher's own page that only they see, and never mixes them with what readers see.
- **Rules and edge cases:**
  - 1. The publisher's own page shows their drafts apart from their published items and the app never puts the two in one list.
  - 2. The app never shows the count of drafts in the count a reader sees.
  - 3. The app never shows a draft's own preview to a reader, on the rule in MKT-20901.
  - 4. A publisher with no drafts sees no empty part of the page.
  - 5. The app never orders drafts among the published items, on the rule in MKT-13300.
  - 6. The app never shows a draft's own category before the publisher picks one, on the rule in MKT-18400.
  - 7. The app never shows a reader that a publisher has drafts at all.
- **Data:** the listing's own published state.
- **API and events:** none.
- **UI:** the publisher's own page; states: drafts, published.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20900.
- **Acceptance:**
  - [ ] Kept apart.
  - [ ] Counts separate.
  - [ ] No preview to readers.
  - [ ] No empty part.
  - [ ] Nothing shown.
- **Test plan:** unit (publisher page lists), manual script (open a publisher's page with one draft and one item).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher's page with drafts at commit 37105ab.
- **Arabic and RTL:** The page follows the app's own direction.

### MKT-20904 What a draft never does

- **Parent / sub-features:** child of MKT-20900, children MKT-20904.1 (the limits), MKT-20904.2 (the reader), MKT-20904.3 (limits)
- **What it does:** Keeps a draft a publisher's own work in progress, and never a listing with any effect on readers.
- **Rules and edge cases:**
  - 1. A draft never reaches a reader, a search, a category, or a followed publisher's list, on the rule in MKT-20900.
  - 2. A draft never carries a price and the app never shows one before the listing is published, on the rule in MKT-6000.
  - 3. A draft never appears in a licence line, on the rule in MKT-9100.
  - 4. A draft never takes a version and the app never shows one in a changelog, on the rule in MKT-20700.
  - 5. A draft never holds a review and the app never shows a review on it, on the rule in MKT-17600.
  - 6. A draft never counts toward an item that another item needs, on the rule in MKT-8200.
  - 7. A draft never reaches a reader when the publisher's account closes, on the rule in MKT-18901.
- **Data:** the listing's own draft.
- **API and events:** none.
- **UI:** the publisher's own page; states: any draft.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20900.
- **Acceptance:**
  - [ ] Nothing reaches readers.
  - [ ] No price.
  - [ ] No licence line.
  - [ ] No version.
  - [ ] No reviews.
- **Test plan:** unit (draft has no public effects), manual script (search for a draft's name and open its category).
- **Sources:** our design.
- **Baseline:** no rule covers what a draft never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
