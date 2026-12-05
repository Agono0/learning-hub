# 07.332 Design marketplace: a listing whose own screenshots carry words for a reader

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a listing is MKT-26000, a listing whose own preview the reader plays is MKT-28200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33200 A listing whose own screenshots carry words for a reader

- **Parent / sub-features:** child of MKT-26000, children MKT-33200.1 (the words), MKT-33200.2 (the publisher), MKT-33200.3 (limits)
- **What it does:** Lets a publisher write words for each screenshot that a reader hears or reads without seeing it, and never writes them for the publisher.
- **Rules and edge cases:**
  - 1. A publisher writes words for a screenshot that describe it, on the rule in MKT-26000.
  - 2. The app never writes those words for a publisher, on the rule in MKT-33204.
  - 3. A publisher who writes them sees them beside the screenshot, on the rule in MKT-33200.
  - 4. The app never changes a publisher's own words for a screenshot, on the rule in MKT-33200.
  - 5. A reader who cannot see the picture hears the words, on the rule in MKT-33202.
  - 6. The app never counts those words as the listing's own description, on the rule in MKT-33204.
  - 7. A publisher who leaves them out sees one plain line that some readers will miss the picture, on the rule in MKT-33201.
- **Data:** each screenshot's own words.
- **API and events:** none.
- **UI:** the publisher's own page; states: words written.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Words per screenshot.
  - [ ] Nothing written for them.
  - [ ] Shown beside it.
  - [ ] Words kept.
  - [ ] Line when missing.
- **Test plan:** unit (words path), manual script (write words for two screenshots and read the listing with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers words written for a screenshot.
- **Arabic and RTL:** The words read in each reader's own direction.

### MKT-33201 A screenshot with no words

- **Parent / sub-features:** child of MKT-33200, children MKT-33201.1 (the gap), MKT-33201.2 (the reader), MKT-33201.3 (limits)
- **What it does:** Tells a reader plainly that a screenshot has no words, and never invents a description.
- **Rules and edge cases:**
  - 1. A screenshot with no words says so to a reader who needs them, on the rule in MKT-26000.
  - 2. The app never invents words for a screenshot, on the rule in MKT-33204.
  - 3. A reader who hears the line can still buy the item, on the rule in MKT-33201.
  - 4. The app never hides a screenshot that has no words, on the rule in MKT-33201.
  - 5. A publisher who looks sees which screenshots have no words, on the rule in MKT-33200.
  - 6. The app never counts a screenshot without words as a broken listing, on the rule in MKT-33204.
  - 7. A publisher who writes them later sees the line go, on the rule in MKT-33201.
- **Data:** each screenshot's own words.
- **API and events:** none.
- **UI:** the listing; states: no words.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing invented.
  - [ ] Buying still possible.
  - [ ] Screenshot still shown.
  - [ ] Line goes later.
- **Test plan:** unit (gap path), manual script (read a listing whose screenshots have no words).
- **Sources:** our design.
- **Baseline:** no rule covers a screenshot with no words at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-33202 A reader who hears the listing

- **Parent / sub-features:** child of MKT-33200, children MKT-33202.1 (the hearing), MKT-33202.2 (the reader), MKT-33202.3 (limits)
- **What it does:** Reads the listing's own words and each screenshot's words in order to a reader who cannot see it, and never reads a part twice.
- **Rules and edge cases:**
  - 1. A reader who cannot see hears the listing's own words in order, on the rule in MKT-26000.
  - 2. The app never reads the same part twice, on the rule in MKT-33204.
  - 3. A reader who hears it hears each screenshot's words where the picture sits, on the rule in MKT-33202.
  - 4. The app never reads a publisher's own markup aloud, on the rule in MKT-33202.
  - 5. A publisher who reads the same way hears the same order, on the rule in MKT-33200.
  - 6. The app never counts a read aloud as a play of the preview, on the rule in MKT-33204.
  - 7. A reader who stops sees the listing where they stopped, on the rule in MKT-33202.
- **Data:** the listing's own words.
- **API and events:** none.
- **UI:** the listing; states: read aloud.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33200.
- **Acceptance:**
  - [ ] Read in order.
  - [ ] Nothing twice.
  - [ ] Words at the picture.
  - [ ] No markup read.
  - [ ] Stop keeps the place.
- **Test plan:** unit (hearing path), manual script (read a listing aloud with a screen reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who hears the listing at commit 37105ab.
- **Arabic and RTL:** The words are read in each reader's own direction.

### MKT-33203 Words for a screenshot the publisher replaces

- **Parent / sub-features:** child of MKT-33200, children MKT-33203.1 (the replacement), MKT-33203.2 (the reader), MKT-33203.3 (limits)
- **What it does:** Drops a replaced screenshot's own words with it, and never leaves old words beside a new picture.
- **Rules and edge cases:**
  - 1. Replacing a screenshot drops its own words, on the rule in MKT-26000.
  - 2. The app never leaves old words beside a new picture, on the rule in MKT-33204.
  - 3. A publisher who replaces one sees one plain line asking for new words, on the rule in MKT-33203.
  - 4. The app never copies the old words to the new picture, on the rule in MKT-33203.
  - 5. A reader hears the new picture's words only, on the rule in MKT-33200.
  - 6. The app never counts missing words as a broken listing, on the rule in MKT-33204.
  - 7. A publisher who writes them sees the listing whole again, on the rule in MKT-33203.
- **Data:** each screenshot's own words.
- **API and events:** none.
- **UI:** the publisher's own page; states: words needed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33200.
- **Acceptance:**
  - [ ] Old words gone.
  - [ ] Nothing stale.
  - [ ] Asked for new ones.
  - [ ] Nothing copied.
  - [ ] New words work.
- **Test plan:** unit (replacement path), manual script (replace a screenshot that had words).
- **Sources:** our design.
- **Baseline:** no rule covers words for a screenshot the publisher replaces at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-33204 What screenshot words never change

- **Parent / sub-features:** child of MKT-33200, children MKT-33204.1 (the limits), MKT-33204.2 (the reader), MKT-33204.3 (limits)
- **What it does:** Keeps words a description of a picture, and never a change to the listing's own price, licence or a reader's own record.
- **Rules and edge cases:**
  - 1. Words never change a listing's own price, on the rule in MKT-25600.
  - 2. Words never change the listing's own licence, on the rule in MKT-27800.
  - 3. Words never change the listing's own description, on the rule in MKT-33204.
  - 4. Words never change a reader's own purchase, on the rule in MKT-33204.
  - 5. Words never change what a search finds about the item, on the rule in MKT-28900.
  - 6. Words never change another publisher's own screenshots, on the rule in MKT-33204.
  - 7. Words never change what the marketplace stores about a reader, on the rule in MKT-33204.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any words.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33200.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Description kept.
  - [ ] Purchases kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (write words for screenshots and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what screenshot words never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
