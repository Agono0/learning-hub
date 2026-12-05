# 07.217 Design marketplace: a listing whose screenshots the publisher reorders

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing with more than one screenshot is MKT-11800, moving between screenshots is MKT-11801, and a screenshot a publisher replaces is MKT-18802.

### MKT-21700 A listing whose screenshots the publisher reorders

- **Parent / sub-features:** child of MKT-11800, children MKT-21700.1 (the order), MKT-21700.2 (the reader), MKT-21700.3 (limits)
- **What it does:** Lets a publisher change which screenshot a reader sees first, and never leaves a reader's own place in the wrong picture.
- **Rules and edge cases:**
  - 1. The first screenshot a reader sees is the one the publisher put first, on the rule in MKT-11800.
  - 2. The app never keeps the old order for a reader who looked at the listing before.
  - 3. The app never changes a screenshot's own picture through a reorder.
  - 4. The app never counts a reorder as a new screenshot, on the rule in MKT-18802.
  - 5. A reader moving between screenshots after a reorder sees them in the new order, on the rule in MKT-21702.
  - 6. The app never shows a reader a line about the change.
  - 7. The app never reorders the screenshots on its own, on the rule in MKT-10903.
- **Data:** the listing's own screenshot order.
- **API and events:** none.
- **UI:** the listing; states: order changed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots.
- **Dependencies:** MKT-11800.
- **Acceptance:**
  - [ ] First picture as set.
  - [ ] Pictures unchanged.
  - [ ] Not a new screenshot.
  - [ ] New order for a reader moving.
  - [ ] Nothing said.
- **Test plan:** unit (order stored), manual script (reorder two screenshots and open the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's screenshots at commit 37105ab and no rule covers their order.
- **Arabic and RTL:** The row of screenshots follows the page's direction.

### MKT-21701 The first screenshot after a reorder

- **Parent / sub-features:** child of MKT-21700, children MKT-21701.1 (the first), MKT-21701.2 (the reader), MKT-21701.3 (limits)
- **What it does:** Shows the publisher's chosen first picture in a search result and a link's preview, and never an older one.
- **Rules and edge cases:**
  - 1. A search result shows the first screenshot the publisher set, on the rule in MKT-19900.
  - 2. The app never keeps the old first picture in a link's own preview.
  - 3. The app never shows a picture the publisher removed as the first one, on the rule in MKT-21703.
  - 4. The app never shows a different first picture on the listing and in a result.
  - 5. A listing with one screenshot shows it first and the app never shows an empty frame before it.
  - 6. The app never crops the first picture to a shape the listing does not use, on the rule in MKT-11803.
  - 7. The app never shows the reader a count of screenshots in a result, on the rule in MKT-21303.
- **Data:** the listing's own screenshot order.
- **API and events:** none.
- **UI:** search results; states: first picture.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots.
- **Dependencies:** MKT-21700.
- **Acceptance:**
  - [ ] Chosen picture first.
  - [ ] Same in a result and on the listing.
  - [ ] Removed picture not shown.
  - [ ] One screenshot handled.
  - [ ] No count.
- **Test plan:** unit (first screenshot), manual script (reorder screenshots and search the item).
- **Sources:** our design.
- **Baseline:** no rule covers the first screenshot after a reorder at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21702 A reader moving between screenshots after a reorder

- **Parent / sub-features:** child of MKT-21700, children MKT-21702.1 (the reader), MKT-21702.2 (the pictures), MKT-21702.3 (limits)
- **What it does:** Keeps a reader's own place in the row when the order changes under them, and never shows them the same picture twice.
- **Rules and edge cases:**
  - 1. A reader who is looking at a picture keeps that picture when the order changes and the app never swaps it under them, on the rule in MKT-15901.
  - 2. The app never shows the same picture twice after a reorder.
  - 3. A reader who moves on from their picture sees the new order from that point, on the rule in MKT-11801.
  - 4. The app never moves the reader back to the first picture on their behalf.
  - 5. A reader who reloads sees the listing as it stands.
  - 6. The app never counts the reader's own place as a picture they chose.
  - 7. The app never keeps a picture the publisher removed in the reader's own place, on the rule in MKT-21703.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: reordered under the reader.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots.
- **Dependencies:** MKT-21700.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] No picture twice.
  - [ ] New order from there.
  - [ ] Nothing moved for the reader.
  - [ ] Removed picture gone.
- **Test plan:** unit (place across a reorder), manual script (reorder screenshots while a listing page is open).
- **Sources:** our design.
- **Baseline:** no rule covers a reader moving between screenshots after a reorder at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21703 A reorder and a screenshot the publisher removes

- **Parent / sub-features:** child of MKT-21700, children MKT-21703.1 (the removal), MKT-21703.2 (the reader), MKT-21703.3 (limits)
- **What it does:** Takes a removed picture out of the row and out of the first place, and never leaves a gap behind.
- **Rules and edge cases:**
  - 1. A removed screenshot leaves the row and the app never shows an empty frame in its place, on the rule in MKT-10903.
  - 2. The app never keeps the removed picture as the listing's first one, on the rule in MKT-21701.
  - 3. The next picture in the publisher's own order becomes first and the app never picks one itself.
  - 4. The app never shows the reader the picture that was removed.
  - 5. A reader whose own place was that picture moves to the one beside it.
  - 6. The app never counts the removal as a reorder, on the rule in MKT-21700.
  - 7. A listing whose only screenshot is removed shows no pictures and the app never shows a blank row, on the rule in MKT-17800.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: picture removed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots.
- **Dependencies:** MKT-21700.
- **Acceptance:**
  - [ ] No gap.
  - [ ] Next one first.
  - [ ] Removed picture not shown.
  - [ ] Reader's place moved.
  - [ ] Empty row not shown.
- **Test plan:** unit (screenshot removed), manual script (remove the first screenshot and open the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a reorder with a removed screenshot at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21704 What a reorder never changes

- **Parent / sub-features:** child of MKT-21700, children MKT-21704.1 (the limits), MKT-21704.2 (the reader), MKT-21704.3 (limits)
- **What it does:** Keeps a reorder a change to the order of pictures, and never a change to the listing or the item.
- **Rules and edge cases:**
  - 1. A reorder never changes the listing's own words, its category, or its price, on the rule in MKT-5000.
  - 2. A reorder never changes the item's own version, on the rule in MKT-11000.
  - 3. A reorder never changes a screenshot's own picture, on the rule in MKT-18802.
  - 4. A reorder never appears as a new version or a changelog entry, on the rule in MKT-20700.
  - 5. A reorder never reaches a reader who has not opened the listing, on the rule in MKT-21701.
  - 6. A reorder never changes what a reader copies out of the listing.
  - 7. A reorder never survives a withdrawal as a separate page, on the rule in MKT-9900.
- **Data:** the listing's own screenshot order.
- **API and events:** none.
- **UI:** the listing; states: any order.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots.
- **Dependencies:** MKT-21700.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Version untouched.
  - [ ] Pictures untouched.
  - [ ] Not a changelog entry.
  - [ ] Nothing reaches other readers.
- **Test plan:** unit (reorder has no other effect), manual script (reorder screenshots and read the changelog).
- **Sources:** our design.
- **Baseline:** no rule covers what a reorder never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
