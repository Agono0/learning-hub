# 07.330 Design marketplace: a publisher who replaces a listing's own screenshots

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a listing is MKT-26000, a listing whose own preview the reader plays is MKT-28200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33000 A publisher who replaces a listing's own screenshots

- **Parent / sub-features:** child of MKT-26000, children MKT-33000.1 (the replacement), MKT-33000.2 (the publisher), MKT-33000.3 (limits)
- **What it does:** Replaces a listing's own screenshots with new ones, and never leaves a buyer's own copy of the item different for it.
- **Rules and edge cases:**
  - 1. A publisher replaces a listing's own screenshots, on the rule in MKT-26000.
  - 2. The app never changes a buyer's own copy of the item for new screenshots, on the rule in MKT-33004.
  - 3. A publisher who replaces them sees the old and new side by side before saving, on the rule in MKT-33000.
  - 4. The app never keeps a replaced screenshot in the listing, on the rule in MKT-33000.
  - 5. A reader who looks sees the new screenshots only, on the rule in MKT-33002.
  - 6. The app never counts a replacement as a new listing, on the rule in MKT-33004.
  - 7. A publisher who replaces them again sees the newest set, on the rule in MKT-33001.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the publisher's own page; states: replaced.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Replace works.
  - [ ] Buyer copies kept.
  - [ ] Old and new shown.
  - [ ] Old ones gone.
  - [ ] Newest set shown.
- **Test plan:** unit (replace path), manual script (replace two screenshots and read the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers replacing screenshots.
- **Arabic and RTL:** Each screenshot keeps its own direction.

### MKT-33001 A screenshot the publisher removes and keeps

- **Parent / sub-features:** child of MKT-33000, children MKT-33001.1 (the kept one), MKT-33001.2 (the publisher), MKT-33001.3 (limits)
- **What it does:** Takes a screenshot out of the listing and keeps it in the publisher's own files, and never deletes it from their device.
- **Rules and edge cases:**
  - 1. A publisher takes a screenshot out of the listing, on the rule in MKT-26000.
  - 2. The app never deletes a screenshot from the publisher's own device, on the rule in MKT-33004.
  - 3. A publisher who removes one sees it kept in their own files, on the rule in MKT-33001.
  - 4. The app never leaves a gap where the screenshot was, on the rule in MKT-33001.
  - 5. A reader sees the other screenshots close up, on the rule in MKT-33000.
  - 6. The app never counts a removal as a withdrawn listing, on the rule in MKT-33004.
  - 7. A publisher who adds it back sees it in its old place, on the rule in MKT-33001.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the publisher's own page; states: one removed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33000.
- **Acceptance:**
  - [ ] Removed from listing.
  - [ ] Kept in files.
  - [ ] No gap.
  - [ ] Others shown.
  - [ ] Adding back works.
- **Test plan:** unit (remove path), manual script (remove a screenshot and add it back).
- **Sources:** our design.
- **Baseline:** no rule covers a screenshot removed and kept at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-33002 A reader who saved a screenshot from the listing

- **Parent / sub-features:** child of MKT-33000, children MKT-33002.1 (the saved copy), MKT-33002.2 (the reader), MKT-33002.3 (limits)
- **What it does:** Says plainly that a reader's own saved copy stays with them when a screenshot is replaced, and never reaches into their device to change it.
- **Rules and edge cases:**
  - 1. A reader's own saved copy stays as it was, on the rule in MKT-26000.
  - 2. The app never reaches into a reader's own device to change a saved copy, on the rule in MKT-33004.
  - 3. A reader who looks at the listing sees the new screenshots, on the rule in MKT-33002.
  - 4. The app never shows a reader their old copy as the listing's own, on the rule in MKT-33002.
  - 5. A publisher who replaces them sees no reader's own saved copies, on the rule in MKT-33000.
  - 6. The app never counts a saved copy as a purchase, on the rule in MKT-33004.
  - 7. A reader who saves a new one sees it as it is now, on the rule in MKT-33002.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: saved copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33000.
- **Acceptance:**
  - [ ] Saved copy kept.
  - [ ] Device untouched.
  - [ ] New ones shown.
  - [ ] Old not shown as current.
  - [ ] New save current.
- **Test plan:** unit (saved path), manual script (save a screenshot, replace it, and look again).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who saved a screenshot at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-33003 A replacement screenshot that does not load

- **Parent / sub-features:** child of MKT-33000, children MKT-33003.1 (the failure), MKT-33003.2 (the publisher), MKT-33003.3 (limits)
- **What it does:** Says plainly when a replacement screenshot does not load, and never shows readers an empty frame.
- **Rules and edge cases:**
  - 1. A replacement that does not load says so in one plain line, on the rule in MKT-26000.
  - 2. The app never shows a reader an empty frame, on the rule in MKT-33004.
  - 3. A publisher who sees the line can add the screenshot again, on the rule in MKT-33003.
  - 4. The app never brings back the replaced screenshot to fill the gap, on the rule in MKT-33003.
  - 5. A reader sees the listing with the screenshots that load, on the rule in MKT-33000.
  - 6. The app never counts a failed screenshot as a withdrawn listing, on the rule in MKT-33004.
  - 7. A reader who reloads after a fix sees the new screenshot, on the rule in MKT-33003.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: screenshot failed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No empty frame.
  - [ ] Adding again works.
  - [ ] Nothing restored.
  - [ ] Screenshot after a fix.
- **Test plan:** unit (failure path), manual script (add a screenshot whose own address is broken).
- **Sources:** our design.
- **Baseline:** no rule covers a replacement screenshot that does not load at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-33004 What replaced screenshots never change

- **Parent / sub-features:** child of MKT-33000, children MKT-33004.1 (the limits), MKT-33004.2 (the publisher), MKT-33004.3 (limits)
- **What it does:** Keeps screenshots a way to show the item, and never a change to the item, its price or a reader's own copy.
- **Rules and edge cases:**
  - 1. Screenshots never change an item's own files, on the rule in MKT-33004.
  - 2. Screenshots never change a listing's own price, on the rule in MKT-25600.
  - 3. Screenshots never change the listing's own licence, on the rule in MKT-27800.
  - 4. Screenshots never change a reader's own copy of the item, on the rule in MKT-33004.
  - 5. Screenshots never change what a search finds about the item, on the rule in MKT-28900.
  - 6. Screenshots never change another publisher's own listing, on the rule in MKT-33004.
  - 7. Screenshots never change what the marketplace stores about a reader, on the rule in MKT-33004.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any screenshots.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33000.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Copies kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (replace screenshots and compare the item's files).
- **Sources:** our design.
- **Baseline:** no rule covers what replaced screenshots never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
