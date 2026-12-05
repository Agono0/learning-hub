# 07.274 Design marketplace: a publisher who replaces a screenshot a reader reported

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Screenshots that no longer match the item are MKT-19000, a reader who reports a listing is MKT-18100, and picture files live in `packages/db/src/repos/images.ts`.

### MKT-27400 A publisher who replaces a screenshot a reader reported

- **Parent / sub-features:** child of MKT-19000, children MKT-27400.1 (the replacement), MKT-27400.2 (the user), MKT-27400.3 (limits)
- **What it does:** Lets a publisher replace a screenshot a reader reported, and never leaves the report open once the picture changes.
- **Rules and edge cases:**
  - 1. A replacement screenshot shows on the listing at once, on the rule in MKT-19000.
  - 2. The app never keeps the reported screenshot on the listing after a replacement, on the rule in MKT-27404.
  - 3. A reader who reported a screenshot sees the report closed with the new picture, on the rule in MKT-27400.
  - 4. The app never tells the reporting reader who replaced the picture, on the rule in MKT-27400.
  - 5. A publisher who replaces a reported screenshot sees the report leave their own queue, on the rule in MKT-18100.
  - 6. The app never counts a replacement as a new listing, on the rule in MKT-27404.
  - 7. A reader who reported a picture that still breaks a rule reports again, on the rule in MKT-27402.
- **Data:** the listing's own screenshots and the report.
- **API and events:** none.
- **UI:** the item page; states: screenshot replaced.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-19000.
- **Acceptance:**
  - [ ] New picture shows.
  - [ ] Reported one gone.
  - [ ] Report closed.
  - [ ] Reporter not named.
  - [ ] Queue cleared.
- **Test plan:** unit (replacement path), manual script (report a screenshot and replace it as the publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds a listing's own pictures at commit 37105ab and no rule covers replacing one a reader reported.
- **Arabic and RTL:** A replacement keeps the direction it was made in, and a right to left screenshot is not mirrored on the listing.

### MKT-27401 A report a publisher answers without a replacement

- **Parent / sub-features:** child of MKT-27400, children MKT-27401.1 (the answer), MKT-27401.2 (the user), MKT-27401.3 (limits)
- **What it does:** Lets a publisher answer a screenshot report with a reason instead of a new picture, and never closes the report on the reader's behalf.
- **Rules and edge cases:**
  - 1. A publisher answers a report with a reason and no new picture, on the rule in MKT-27400.
  - 2. The app never closes a report from the publisher's own answer alone, on the rule in MKT-27404.
  - 3. A reader who reported sees the reason and the picture unchanged, on the rule in MKT-27401.
  - 4. The app never hides a reported picture behind an answer, on the rule in MKT-27401.
  - 5. A reader who accepts the reason sees the report closed, on the rule in MKT-18100.
  - 6. The app never counts an answer as a moderation decision, on the rule in MKT-27404.
  - 7. A publisher who answers twice sees one reason on the report, on the rule in MKT-27401.
- **Data:** the listing's own screenshots and the report.
- **API and events:** none.
- **UI:** the item page; states: report answered.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-27400.
- **Acceptance:**
  - [ ] Reason shown.
  - [ ] Report open until the reader accepts.
  - [ ] Picture unchanged.
  - [ ] One reason.
  - [ ] Not a moderation decision.
- **Test plan:** unit (answer path), manual script (answer a screenshot report with a reason).
- **Sources:** our design.
- **Baseline:** no rule covers a report a publisher answers without a replacement at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27402 A report the marketplace upholds

- **Parent / sub-features:** child of MKT-27400, children MKT-27402.1 (the decision), MKT-27402.2 (the user), MKT-27402.3 (limits)
- **What it does:** Takes a reported screenshot off the listing when the marketplace upholds the report, and never takes the whole listing down for one picture.
- **Rules and edge cases:**
  - 1. A reported picture comes off the listing when the report is upheld, on the rule in MKT-27400.
  - 2. The app never takes the whole listing down for one reported picture, on the rule in MKT-27404.
  - 3. A reader who reported sees the picture gone and the listing still there, on the rule in MKT-27402.
  - 4. The app never tells the reporting reader who upheld the report, on the rule in MKT-27402.
  - 5. A publisher whose picture was taken down sees why in one line, on the rule in MKT-18100.
  - 6. The app never counts a taken down picture as an install change, on the rule in MKT-27404.
  - 7. A publisher who uploads the same picture again sees it refused, on the rule in MKT-27402.
- **Data:** the listing's own screenshots and the report.
- **API and events:** none.
- **UI:** the item page; states: report upheld.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-27400.
- **Acceptance:**
  - [ ] Picture gone.
  - [ ] Listing kept.
  - [ ] Reason shown to the publisher.
  - [ ] Same picture refused.
  - [ ] Nothing named about the reporter.
- **Test plan:** unit (uphold path), manual script (uphold a report and open the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a report the marketplace upholds at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27403 A replacement that breaks the listing's own order

- **Parent / sub-features:** child of MKT-27400, children MKT-27403.1 (the order), MKT-27403.2 (the user), MKT-27403.3 (limits)
- **What it does:** Puts a replacement screenshot in the place the reported one held, and never moves the other screenshots.
- **Rules and edge cases:**
  - 1. A replacement takes the reported picture's own place in the order, on the rule in MKT-27400.
  - 2. The app never moves the other screenshots through a replacement, on the rule in MKT-27404.
  - 3. A reader who saw the listing before sees the same first picture after, on the rule in MKT-27403.
  - 4. The app never counts a replacement as a reorder, on the rule in MKT-27403.
  - 5. A publisher who replaces the first picture sees it stay first, on the rule in MKT-27400.
  - 6. The app never changes the listing's own description through a replacement, on the rule in MKT-27404.
  - 7. A reader who saved the old picture keeps their own copy, on the rule in MKT-26401.
- **Data:** the listing's own screenshots and their order.
- **API and events:** none.
- **UI:** the item page; states: replacement in place.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-27400.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Others not moved.
  - [ ] First picture still first.
  - [ ] Not counted as a reorder.
  - [ ] Saved copies kept.
- **Test plan:** unit (order path), manual script (replace the first screenshot and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a replacement that breaks the listing's own order at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27404 What a replacement never changes

- **Parent / sub-features:** child of MKT-27400, children MKT-27404.1 (the limits), MKT-27404.2 (the user), MKT-27404.3 (limits)
- **What it does:** Keeps a replacement a change to one picture, and never a change to the item's own files, its price, or another reader's copy.
- **Rules and edge cases:**
  - 1. A replacement never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A replacement never changes the item's own price or licence, on the rule in MKT-16200.
  - 3. A replacement never changes another listing's own screenshots, on the rule in MKT-27400.
  - 4. A replacement never changes the item's own install count, on the rule in MKT-13200.
  - 5. A replacement never changes a reader's own saved copy of the old picture, on the rule in MKT-26401.
  - 6. A replacement never changes the listing's own description, on the rule in MKT-27403.
  - 7. A replacement never changes what a search finds for the item, on the rule in MKT-27404.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any replacement.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-27400.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Other listings kept.
  - [ ] Counts kept.
  - [ ] Saved copies kept.
- **Test plan:** unit (no stored change beyond the picture), manual script (replace a screenshot and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a replacement never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
