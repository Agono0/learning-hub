# 07.301 Design marketplace: a listing whose own screenshots carry words

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item with no screenshot is MKT-9600, a listing in another language is MKT-9200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30100 A listing whose own screenshots carry words

- **Parent / sub-features:** child of MKT-9600, children MKT-30100.1 (the words), MKT-30100.2 (the publisher), MKT-30100.3 (limits)
- **What it does:** Lets a publisher describe what a screenshot shows in words, and never leaves a reader who cannot see it with nothing.
- **Rules and edge cases:**
  - 1. A screenshot can carry the publisher's own words about what it shows, on the rule in MKT-9600.
  - 2. The app never leaves a reader who cannot see a screenshot with nothing, on the rule in MKT-30104.
  - 3. A publisher who writes words for a screenshot sees them beside it on the listing, on the rule in MKT-30100.
  - 4. The app never writes words for a screenshot on the publisher's behalf, on the rule in MKT-30100.
  - 5. A reader who uses a screen reader hears the publisher's own words, on the rule in MKT-30102.
  - 6. The app never counts a screenshot's words as a description of the item, on the rule in MKT-30104.
  - 7. A publisher who leaves the words empty sees a plain note asking for them, on the rule in MKT-30101.
- **Data:** the screenshot's own words.
- **API and events:** none.
- **UI:** the publisher's own page; states: words written.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-9600.
- **Acceptance:**
  - [ ] Words attachable.
  - [ ] Readers who cannot see get words.
  - [ ] Words shown beside the shot.
  - [ ] Nothing written for them.
  - [ ] Note when empty.
- **Test plan:** unit (words path), manual script (write words for a screenshot and read the listing with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers words on screenshots.
- **Arabic and RTL:** The words read in the publisher's own direction.

### MKT-30101 A screenshot the publisher adds without words

- **Parent / sub-features:** child of MKT-30100, children MKT-30101.1 (the missing words), MKT-30101.2 (the publisher), MKT-30101.3 (limits)
- **What it does:** Says plainly that a screenshot has no words yet, and never blocks a listing for it.
- **Rules and edge cases:**
  - 1. A screenshot with no words shows a plain note to the publisher, on the rule in MKT-30100.
  - 2. The app never blocks a listing because a screenshot has no words, on the rule in MKT-30104.
  - 3. A publisher who sees the note can add words at any time, on the rule in MKT-30101.
  - 4. The app never fills the words from the screenshot's own file name, on the rule in MKT-30101.
  - 5. A reader sees the listing as any other, on the rule in MKT-30100.
  - 6. The app never counts a missing note as a broken listing, on the rule in MKT-30104.
  - 7. A publisher who adds words later sees the note go, on the rule in MKT-30101.
- **Data:** the screenshot's own words.
- **API and events:** none.
- **UI:** the publisher's own page; states: words missing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30100.
- **Acceptance:**
  - [ ] Note shown.
  - [ ] Listing not blocked.
  - [ ] Words added later.
  - [ ] No file name used.
  - [ ] Note gone after adding.
- **Test plan:** unit (missing path), manual script (add a screenshot with no words and add them later).
- **Sources:** our design.
- **Baseline:** no rule covers a screenshot added without words at commit 37105ab.
- **Arabic and RTL:** The note reads in the publisher's own direction.

### MKT-30102 A reader who hears a screenshot's words

- **Parent / sub-features:** child of MKT-30100, children MKT-30102.1 (the hearing), MKT-30102.2 (the publisher), MKT-30102.3 (limits)
- **What it does:** Reads a screenshot's own words in the reader's own language and order, and never reads the screenshot's file name.
- **Rules and edge cases:**
  - 1. A reader who cannot see a screenshot hears its words, on the rule in MKT-30100.
  - 2. The app never reads a screenshot's own file name aloud, on the rule in MKT-30104.
  - 3. A reader who hears the words hears them in the listing's own language, on the rule in MKT-30102.
  - 4. The app never reads a word the publisher did not write, on the rule in MKT-30102.
  - 5. A publisher who wrote words in one language sees them unchanged for every reader, on the rule in MKT-30100.
  - 6. The app never counts a heard word as a review, on the rule in MKT-30104.
  - 7. A reader who skips a screenshot hears the next one's words, on the rule in MKT-30102.
- **Data:** the screenshot's own words.
- **API and events:** none.
- **UI:** the listing; states: heard.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30100.
- **Acceptance:**
  - [ ] Words heard.
  - [ ] No file names.
  - [ ] Listing's language used.
  - [ ] Nothing added.
  - [ ] Next screenshot's words follow.
- **Test plan:** unit (reading path), manual script (read a listing with three screenshots by screen reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who hears a screenshot's words at commit 37105ab.
- **Arabic and RTL:** The words read in the reader's own direction.

### MKT-30103 Words that no longer match a renamed item

- **Parent / sub-features:** child of MKT-30100, children MKT-30103.1 (the old name), MKT-30103.2 (the publisher), MKT-30103.3 (limits)
- **What it does:** Leaves a screenshot's own words as the publisher wrote them when the item is renamed, and never rewrites them.
- **Rules and edge cases:**
  - 1. A renamed item keeps the words the publisher wrote for its screenshots, on the rule in MKT-30100.
  - 2. The app never rewrites a screenshot's words when the item's own name changes, on the rule in MKT-30104.
  - 3. A publisher who renames an item sees a plain note about the old name in the words, on the rule in MKT-30103.
  - 4. The app never hides the note from the publisher, on the rule in MKT-30103.
  - 5. A reader hears the words as written, old name and all, on the rule in MKT-30100.
  - 6. The app never counts old words as a broken screenshot, on the rule in MKT-30104.
  - 7. A publisher who updates the words sees the note go, on the rule in MKT-30103.
- **Data:** the screenshot's own words.
- **API and events:** none.
- **UI:** the publisher's own page; states: old name in the words.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30100.
- **Acceptance:**
  - [ ] Words unchanged.
  - [ ] Note shown.
  - [ ] Reader hears them as written.
  - [ ] Note goes after an update.
  - [ ] Nothing marked broken.
- **Test plan:** unit (rename path), manual script (rename an item and read the screenshot's words).
- **Sources:** our design.
- **Baseline:** no rule covers words that no longer match a renamed item at commit 37105ab.
- **Arabic and RTL:** The words keep their own direction.

### MKT-30104 What a screenshot's words never change

- **Parent / sub-features:** child of MKT-30100, children MKT-30104.1 (the limits), MKT-30104.2 (the publisher), MKT-30104.3 (limits)
- **What it does:** Keeps a screenshot's words a description for readers, and never a change to the item, its price or its own description.
- **Rules and edge cases:**
  - 1. Screenshot words never change an item's own price, on the rule in MKT-25600.
  - 2. Screenshot words never change an item's own description, on the rule in MKT-30104.
  - 3. Screenshot words never change the screenshot's own picture, on the rule in MKT-30104.
  - 4. Screenshot words never change a reader's own purchase, on the rule in MKT-30104.
  - 5. Screenshot words never change what a search finds about the item, on the rule in MKT-28900.
  - 6. Screenshot words never change another publisher's own listing, on the rule in MKT-30104.
  - 7. Screenshot words never change what the marketplace stores about a reader, on the rule in MKT-30104.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any words.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30100.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Description kept.
  - [ ] Picture kept.
  - [ ] Purchases kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (write and clear screenshot words and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a screenshot's words never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
