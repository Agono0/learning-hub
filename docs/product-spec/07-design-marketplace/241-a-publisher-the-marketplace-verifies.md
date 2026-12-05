# 07.241 Design marketplace: a publisher the marketplace verifies

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Who published an item is MKT-9000, a publisher who answers a reader is MKT-2100, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24100 A publisher the marketplace verifies

- **Parent / sub-features:** child of MKT-9000, children MKT-24100.1 (the mark), MKT-24100.2 (the reader), MKT-24100.3 (limits)
- **What it does:** Shows a reader that a publisher's own identity was checked, and never words it as a promise about the items.
- **Rules and edge cases:**
  - 1. A mark of a verified publisher shows beside the publisher's own name, on the rule in MKT-9000.
  - 2. The app never words the mark as a promise that the items work.
  - 3. A reader who opens the publisher's own page sees the same mark.
  - 4. The app never shows the mark on an item from another publisher.
  - 5. A mark shows in a search result beside the publisher's own name, on the rule in MKT-19900.
  - 6. The app never counts the mark as a review or a rating, on the rule in MKT-17600.
  - 7. The app never shows the mark to a reader for a publisher who never asked for one.
- **Data:** the publisher's own verification.
- **API and events:** none.
- **UI:** the listing; states: verified, not verified.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-9000.
- **Acceptance:**
  - [ ] Mark beside the name.
  - [ ] No promise.
  - [ ] Same on the publisher's page.
  - [ ] Not on other items.
  - [ ] Not a rating.
- **Test plan:** unit (mark stored), manual script (read an item from a verified publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a publisher's own record at commit 37105ab and no rule covers a verified publisher.
- **Arabic and RTL:** The mark sits on the side the page's direction puts it.

### MKT-24101 A publisher who loses the mark

- **Parent / sub-features:** child of MKT-24100, children MKT-24101.1 (the loss), MKT-24101.2 (the reader), MKT-24101.3 (limits)
- **What it does:** Takes the mark off when a publisher no longer meets the marketplace's own check, and never keeps it on an item already bought.
- **Rules and edge cases:**
  - 1. A publisher who loses the mark shows no mark on any of their items, on the rule in MKT-24100.
  - 2. The app never keeps the mark on an item a reader already bought, on the rule in MKT-9300.
  - 3. A reader who bought from the publisher keeps the item working, on the rule in MKT-24104.
  - 4. The app never tells a reader why the mark went, on the rule in MKT-24103.
  - 5. The app never removes the publisher's own items on its own, on the rule in MKT-9900.
  - 6. A publisher who meets the check again gets the mark back on their items, on the rule in MKT-24100.
  - 7. The app never shows the mark on a publisher's own answer to a reader, on the rule in MKT-2100.
- **Data:** the publisher's own verification.
- **API and events:** none.
- **UI:** the listing; states: mark lost.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-24100.
- **Acceptance:**
  - [ ] No mark anywhere.
  - [ ] Bought items keep working.
  - [ ] No reason given.
  - [ ] Items not removed.
  - [ ] Mark returns.
- **Test plan:** unit (mark cleared), manual script (read an item after the publisher loses the mark).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who loses the mark at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24102 A verified publisher and a similar name

- **Parent / sub-features:** child of MKT-24100, children MKT-24102.1 (the name), MKT-24102.2 (the reader), MKT-24102.3 (limits)
- **What it does:** Keeps a reader from taking one publisher for another with a similar name, and never shows the mark on the one who did not earn it.
- **Rules and edge cases:**
  - 1. Two publishers with similar names each show their own name and their own mark, on the rule in MKT-9000.
  - 2. The app never shows a mark on a publisher who did not earn one, on the rule in MKT-24100.
  - 3. A reader who opens an item sees which publisher it belongs to, on the rule in MKT-9000.
  - 4. The app never merges two publishers' own items, on the rule in MKT-106.
  - 5. A search result shows each item's own publisher, on the rule in MKT-19900.
  - 6. The app never warns a reader about a similar name.
  - 7. The app never refuses a new publisher's own name because another is close to it.
- **Data:** the publisher's own name and verification.
- **API and events:** none.
- **UI:** the listing; states: similar names.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-24100.
- **Acceptance:**
  - [ ] Own names shown.
  - [ ] Mark only where earned.
  - [ ] Items apart.
  - [ ] No warning.
  - [ ] Name allowed.
- **Test plan:** unit (two publishers), manual script (search a name two publishers share).
- **Sources:** our design.
- **Baseline:** no rule covers a verified publisher and a similar name at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24103 A reader who reports a publisher's mark

- **Parent / sub-features:** child of MKT-24100, children MKT-24103.1 (the report), MKT-24103.2 (the reader), MKT-24103.3 (limits)
- **What it does:** Lets a reader say a publisher's own mark is wrong, and never takes the mark off on the report alone.
- **Rules and edge cases:**
  - 1. A reported mark stays until a person looks at it, on the rule in MKT-20700.
  - 2. The app never tells the publisher who reported, on the rule in MKT-20701.
  - 3. A reader who reports sees the same listing afterwards, on the rule in MKT-24100.
  - 4. The app never counts a report as a review, on the rule in MKT-17600.
  - 5. A reader who reports the same mark twice has one report, on the rule in MKT-20702.
  - 6. The app never shows the reader a line about the report's own outcome, on the rule in MKT-20704.
  - 7. A person who finds the mark wrong takes it off every item of that publisher, on the rule in MKT-24101.
- **Data:** the publisher's own verification and the report.
- **API and events:** none.
- **UI:** the listing; states: reported.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-24100.
- **Acceptance:**
  - [ ] Mark stays.
  - [ ] Reporter not named.
  - [ ] Listing unchanged.
  - [ ] One report.
  - [ ] Removal is complete.
- **Test plan:** unit (report recorded), manual script (report a mark and read the listing again).
- **Sources:** our design.
- **Baseline:** no rule covers a report about a publisher's mark at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24104 What a mark of a verified publisher never changes

- **Parent / sub-features:** child of MKT-24100, children MKT-24104.1 (the limits), MKT-24104.2 (the reader), MKT-24104.3 (limits)
- **What it does:** Keeps a mark a fact about the publisher's own identity, and never a change to an item, its price, or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A mark never changes an item's own price or version, on the rule in MKT-11000.
  - 2. A mark never changes the licence line, on the rule in MKT-9100.
  - 3. A mark never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 4. A mark never changes what a reader who bought keeps, on the rule in MKT-9300.
  - 5. A mark never appears in a review or in an item's own figure.
  - 6. A mark never reaches a reader who has not opened a listing, on the rule in MKT-24100.
  - 7. A mark never changes what a search finds beyond its own line, on the rule in MKT-19900.
- **Data:** the publisher's own verification.
- **API and events:** none.
- **UI:** the listing; states: any mark.
- **Repo placement:** `packages/core/src/plugin.ts` for the publisher's own record.
- **Dependencies:** MKT-24100.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Licence untouched.
  - [ ] Reviews untouched.
  - [ ] Purchase kept.
  - [ ] Search shows only the line.
- **Test plan:** unit (mark has no other effect), manual script (read a verified publisher's item and a plain one).
- **Sources:** our design.
- **Baseline:** no rule covers what a verified publisher's mark never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
