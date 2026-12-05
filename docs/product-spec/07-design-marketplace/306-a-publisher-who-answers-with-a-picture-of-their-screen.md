# 07.306 Design marketplace: a publisher who answers with a picture of their screen

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who answers with a file is MKT-28500, a publisher who answers with a link is MKT-30200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30600 A publisher who answers with a picture of their screen

- **Parent / sub-features:** child of MKT-28500, children MKT-30600.1 (the picture), MKT-30600.2 (the publisher), MKT-30600.3 (limits)
- **What it does:** Lets a publisher answer a question with one picture, and never shows a reader a picture that carries someone else's own details.
- **Rules and edge cases:**
  - 1. A publisher can answer a question with one picture, on the rule in MKT-28500.
  - 2. The app never shows a reader a picture that carries another person's own details, on the rule in MKT-30604.
  - 3. A publisher who adds a picture sees it in the answer before sending, on the rule in MKT-30600.
  - 4. The app never posts a picture the publisher did not add, on the rule in MKT-30600.
  - 5. A reader who opens the answer sees the picture in full, on the rule in MKT-30602.
  - 6. The app never counts a picture as a new screenshot of the item, on the rule in MKT-30604.
  - 7. A publisher who removes the picture sees the answer's own words kept, on the rule in MKT-30601.
- **Data:** the answer's own picture.
- **API and events:** none.
- **UI:** the publisher's own page; states: picture added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-28500.
- **Acceptance:**
  - [ ] Picture answer works.
  - [ ] Nothing of another person shown.
  - [ ] Preview before sending.
  - [ ] Nothing added for them.
  - [ ] Words kept on removal.
- **Test plan:** unit (picture path), manual script (answer a question with a picture and open it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a publisher answering with a picture.
- **Arabic and RTL:** The picture's own words read in the publisher's direction.

### MKT-30601 A picture a reader cannot load

- **Parent / sub-features:** child of MKT-30600, children MKT-30601.1 (the load), MKT-30601.2 (the publisher), MKT-30601.3 (limits)
- **What it does:** Says plainly when an answer's picture does not load, and never hides the answer because of it.
- **Rules and edge cases:**
  - 1. A picture that does not load says so in one plain line, on the rule in MKT-30600.
  - 2. The app never hides the answer because its picture failed, on the rule in MKT-30604.
  - 3. A reader who sees the line can still read the answer's own words, on the rule in MKT-30601.
  - 4. The app never replaces a failed picture with another, on the rule in MKT-30601.
  - 5. A publisher who sees the line can add the picture again, on the rule in MKT-30600.
  - 6. The app never counts a failed picture as a withdrawn answer, on the rule in MKT-30604.
  - 7. A reader who reloads after a fix sees the picture, on the rule in MKT-30601.
- **Data:** the answer's own picture.
- **API and events:** none.
- **UI:** the listing; states: picture failed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Answer still readable.
  - [ ] No replacement picture.
  - [ ] Publisher can add again.
  - [ ] Picture after a fix.
- **Test plan:** unit (failure path), manual script (break the picture's own address and open the answer).
- **Sources:** our design.
- **Baseline:** no rule covers a picture a reader cannot load at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-30602 A picture a reader wants larger

- **Parent / sub-features:** child of MKT-30600, children MKT-30602.1 (the zoom), MKT-30602.2 (the publisher), MKT-30602.3 (limits)
- **What it does:** Opens an answer's picture larger when a reader taps it, and never leaves the answer behind.
- **Rules and edge cases:**
  - 1. A reader who taps a picture in an answer sees it larger, on the rule in MKT-30600.
  - 2. The app never leaves the answer's own page for a larger picture, on the rule in MKT-30604.
  - 3. A reader who closes the larger picture is back on the answer, on the rule in MKT-30602.
  - 4. The app never changes the picture's own bytes for a zoom, on the rule in MKT-30602.
  - 5. A publisher who sees the zoom sees no reader's own details, on the rule in MKT-30600.
  - 6. The app never counts a zoom as a view of the item, on the rule in MKT-30604.
  - 7. A reader who zooms on a phone sees the same picture as on a laptop, on the rule in MKT-30602.
- **Data:** the answer's own picture.
- **API and events:** none.
- **UI:** the listing; states: picture larger.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30600.
- **Acceptance:**
  - [ ] Larger picture opens.
  - [ ] Answer kept.
  - [ ] Closing returns.
  - [ ] Bytes kept.
  - [ ] Same on both screens.
- **Test plan:** unit (zoom path), manual script (tap a picture in an answer on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a picture a reader wants larger at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-30603 A picture that shows an older version of the item

- **Parent / sub-features:** child of MKT-30600, children MKT-30603.1 (the old version), MKT-30603.2 (the publisher), MKT-30603.3 (limits)
- **What it does:** Leaves an answer's picture as the publisher sent it after an update, and never marks it as current.
- **Rules and edge cases:**
  - 1. An answer's picture stays as the publisher sent it, on the rule in MKT-30600.
  - 2. The app never marks an old picture as showing the current version, on the rule in MKT-30604.
  - 3. A publisher who updates the item sees a plain note about the old picture, on the rule in MKT-30603.
  - 4. The app never removes an old picture from an answer, on the rule in MKT-30603.
  - 5. A reader sees the picture with the date the publisher sent it, on the rule in MKT-30600.
  - 6. The app never counts an old picture as a wrong answer, on the rule in MKT-30604.
  - 7. A publisher who replaces it sees the new picture in the answer, on the rule in MKT-30603.
- **Data:** the answer's own picture.
- **API and events:** none.
- **UI:** the listing; states: older picture.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30600.
- **Acceptance:**
  - [ ] Picture kept.
  - [ ] Not marked current.
  - [ ] Note shown.
  - [ ] Date shown.
  - [ ] Replacement works.
- **Test plan:** unit (old picture path), manual script (update an item after answering with a picture).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that shows an older version at commit 37105ab.
- **Arabic and RTL:** The date reads in the reader's own direction.

### MKT-30604 What a picture in an answer never changes

- **Parent / sub-features:** child of MKT-30600, children MKT-30604.1 (the limits), MKT-30604.2 (the publisher), MKT-30604.3 (limits)
- **What it does:** Keeps a picture in an answer a reply to one question, and never a change to the item, its price or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A picture in an answer never changes an item's own price, on the rule in MKT-25600.
  - 2. A picture in an answer never changes an item's own screenshots, on the rule in MKT-30604.
  - 3. A picture in an answer never changes a reader's own purchase, on the rule in MKT-30604.
  - 4. A picture in an answer never changes the answer's own words, on the rule in MKT-30604.
  - 5. A picture in an answer never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A picture in an answer never changes another publisher's own listing, on the rule in MKT-30604.
  - 7. A picture in an answer never changes what the marketplace stores about a reader, on the rule in MKT-30604.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any picture.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30600.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Screenshots kept.
  - [ ] Purchases kept.
  - [ ] Words kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (answer with a picture and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a picture in an answer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
