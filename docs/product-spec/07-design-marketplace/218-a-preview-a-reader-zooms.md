# 07.218 Design marketplace: a preview a reader zooms

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing with more than one screenshot is MKT-11800, a screenshot on a phone is MKT-11803, and a listing's record is described in `packages/core/src/plugin.ts`.

### MKT-21800 A preview a reader zooms

- **Parent / sub-features:** child of MKT-11803, children MKT-21800.1 (the zoom), MKT-21800.2 (the reader), MKT-21800.3 (limits)
- **What it does:** Lets a reader look closer at a listing's screenshot, and never leaves the listing to do it.
- **Rules and edge cases:**
  - 1. A zoom opens the screenshot in the reader's own view over the listing and the app never sends them to another page.
  - 2. The app never changes the listing's own content through a zoom.
  - 3. A reader who closes the zoom returns to the same place in the listing.
  - 4. The app never zooms a picture the listing does not show, on the rule in MKT-11801.
  - 5. The app never counts a zoom as a reading of the item.
  - 6. A reader who zooms a picture the publisher removed sees the picture as it was when they opened it, on the rule in MKT-21703.
  - 7. The app never shows the picture's own file to the reader, on the rule in MKT-21803.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: zoomed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots; the listing in `apps/web/src/components`.
- **Dependencies:** MKT-11803.
- **Acceptance:**
  - [ ] Zoom over the listing.
  - [ ] Content untouched.
  - [ ] Place kept.
  - [ ] Only shown pictures.
  - [ ] Nothing counted.
- **Test plan:** unit (zoom state), manual script (zoom a screenshot and close it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's screenshots at commit 37105ab and no rule covers a zoom.
- **Arabic and RTL:** The zoomed picture keeps its own framing in either direction.

### MKT-21801 A zoom that goes past the picture's own size

- **Parent / sub-features:** child of MKT-21800, children MKT-21801.1 (the limit), MKT-21801.2 (the reader), MKT-21801.3 (limits)
- **What it does:** Stops a zoom at the picture's own size, and never shows a reader a blur where detail should be.
- **Rules and edge cases:**
  - 1. A zoom stops at the picture's own pixels and the app never enlarges it past them.
  - 2. The app never shows a reader a picture stretched into a blur.
  - 3. The app never tells the reader the picture cannot go further.
  - 4. A picture the publisher uploaded larger zooms further and the app never stops it at a fixed figure.
  - 5. The app never sharpens or redraws a picture to make a zoom look better.
  - 6. A reader who zooms a small picture sees it at its own size and the app never fills the screen with it.
  - 7. The app never counts the limit as a fault in the listing.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: zoomed to the limit.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots.
- **Dependencies:** MKT-21800.
- **Acceptance:**
  - [ ] Stops at the pixels.
  - [ ] No blur.
  - [ ] Nothing said.
  - [ ] Larger picture zooms further.
  - [ ] Nothing redrawn.
- **Test plan:** unit (zoom limit), manual script (zoom a small screenshot as far as it goes).
- **Sources:** our design.
- **Baseline:** no rule covers a zoom past a picture's own size at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21802 A zoom on a phone

- **Parent / sub-features:** child of MKT-21800, children MKT-21802.1 (the phone), MKT-21802.2 (the reader), MKT-21802.3 (limits)
- **What it does:** Lets a reader pinch a screenshot on a phone, and never lets the gesture move the listing behind it.
- **Rules and edge cases:**
  - 1. A pinch on a screenshot zooms the picture and the app never scrolls the listing under it, on the rule in MKT-11803.
  - 2. A finger that drags a zoomed picture moves the picture and the app never closes the zoom.
  - 3. The app never turns a pinch into a change of the listing's own size.
  - 4. A reader who zooms twice in a row stays in the zoom.
  - 5. The app never zooms the whole listing with the picture.
  - 6. A reader who turns the phone while zoomed keeps the picture whole.
  - 7. The app never keeps the zoom for the next picture, on the rule in MKT-21800.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: pinched.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots; the listing in `apps/web/src/components`.
- **Dependencies:** MKT-21800.
- **Acceptance:**
  - [ ] Picture zooms.
  - [ ] Listing does not scroll.
  - [ ] Drag moves the picture.
  - [ ] Zoom kept.
  - [ ] Next picture unzoomed.
- **Test plan:** unit (pinch), manual script (pinch a screenshot on a phone and turn it).
- **Sources:** our design.
- **Baseline:** no rule covers a zoom on a phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21803 A zoomed picture a reader copies

- **Parent / sub-features:** child of MKT-21800, children MKT-21803.1 (the copy), MKT-21803.2 (the reader), MKT-21803.3 (limits)
- **What it does:** Keeps a zoomed picture the publisher's, and never gives a reader a copy of the file.
- **Rules and edge cases:**
  - 1. A zoom never offers the reader the picture's own file, on the rule in MKT-21800.
  - 2. The app never gives the reader a control to save the picture.
  - 3. The app never shows the picture's own address to the reader.
  - 4. A reader who takes a screenshot of the phone takes it themselves and the app never records that.
  - 5. The app never adds a mark to the zoomed picture.
  - 6. The app never sends the zoomed picture anywhere for the reader.
  - 7. The app never counts a zoom as an install of the item, on the rule in MKT-13204.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: zoomed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots.
- **Dependencies:** MKT-21800.
- **Acceptance:**
  - [ ] No file offered.
  - [ ] No save control.
  - [ ] No address shown.
  - [ ] No mark added.
  - [ ] Not counted as an install.
- **Test plan:** unit (no download path), manual script (zoom a screenshot and look for a save control).
- **Sources:** our design.
- **Baseline:** no rule covers copying a zoomed picture at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21804 What a zoom never changes

- **Parent / sub-features:** child of MKT-21800, children MKT-21804.1 (the limits), MKT-21804.2 (the reader), MKT-21804.3 (limits)
- **What it does:** Keeps a zoom a way of looking, and never a change to the listing, the item, or what other readers see.
- **Rules and edge cases:**
  - 1. A zoom never changes the listing's own screenshots, their order, or their words, on the rule in MKT-21700.
  - 2. A zoom never changes the item's own version or its own price, on the rule in MKT-6000.
  - 3. A zoom never reaches another reader, on the rule in MKT-21800.
  - 4. A zoom never appears in the listing's own record of who looked, on the rule in MKT-13200.
  - 5. A zoom never changes what a search result shows, on the rule in MKT-21701.
  - 6. A zoom never survives into another listing the reader opens.
  - 7. A zoom never appears in the item's own figure, on the rule in MKT-17600.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any zoom.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's screenshots.
- **Dependencies:** MKT-21800.
- **Acceptance:**
  - [ ] Screenshots untouched.
  - [ ] Version and price untouched.
  - [ ] Nothing shared.
  - [ ] Results unchanged.
  - [ ] Next listing unzoomed.
- **Test plan:** unit (zoom has no other effect), manual script (zoom and open another listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a zoom never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
