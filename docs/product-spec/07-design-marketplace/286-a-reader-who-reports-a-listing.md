# 07.286 Design marketplace: a reader who reports a listing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Help and disputes for users is MKT-3600, a listing withdrawn while its page is open is MKT-5800, and item records live in `packages/db/src/repos/canvas.ts`.

### MKT-28600 A reader who reports a listing

- **Parent / sub-features:** child of MKT-3600, children MKT-28600.1 (the report), MKT-28600.2 (the reader), MKT-28600.3 (limits)
- **What it does:** Takes a reader's report about a listing in one step, and never tells the publisher who reported them.
- **Rules and edge cases:**
  - 1. A report names one reason from a short list, on the rule in MKT-3600.
  - 2. The app never tells the publisher who made a report, on the rule in MKT-28604.
  - 3. A reader who reports sees a plain line that it was taken, on the rule in MKT-28600.
  - 4. The app never asks a reader to write an essay to report a listing, on the rule in MKT-28604.
  - 5. A reader who reports the same listing twice sees one report, on the rule in MKT-28600.
  - 6. The app never counts a report as a review of the item, on the rule in MKT-25800.
  - 7. A reader whose report is upheld sees the listing withdrawn, on the rule in MKT-28601.
- **Data:** the report and the listing.
- **API and events:** none.
- **UI:** the item page; states: reported.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-3600.
- **Acceptance:**
  - [ ] Reason from a list.
  - [ ] Publisher not told who.
  - [ ] Plain line shown.
  - [ ] Short path to report.
  - [ ] One report per listing.
- **Test plan:** unit (report path), manual script (report a listing and open it as the publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the listing's own records at commit 37105ab and no rule covers reporting a listing.
- **Arabic and RTL:** The reason list reads in the reader's own direction.

### MKT-28601 A listing the marketplace withdraws after a report

- **Parent / sub-features:** child of MKT-28600, children MKT-28601.1 (the withdrawal), MKT-28601.2 (the reader), MKT-28601.3 (limits)
- **What it does:** Takes a listing down after a report is upheld, and never takes away what readers already bought.
- **Rules and edge cases:**
  - 1. An upheld report takes the listing down from search, on the rule in MKT-28600.
  - 2. The app never takes away a reader's own licence through a withdrawal, on the rule in MKT-16200.
  - 3. A reader who bought before sees the item still open, on the rule in MKT-28601.
  - 4. The app never leaves the listing open to new buyers after it is taken down, on the rule in MKT-28604.
  - 5. A publisher sees the listing withdrawn with a plain reason, on the rule in MKT-28601.
  - 6. The app never tells the publisher which reader reported them, on the rule in MKT-28604.
  - 7. A reader who opens an old link to the listing sees it gone with one line, on the rule in MKT-5800.
- **Data:** the listing and its own state.
- **API and events:** none.
- **UI:** the item page; states: withdrawn after a report.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-28600.
- **Acceptance:**
  - [ ] Gone from search.
  - [ ] Licences kept.
  - [ ] Item open for past buyers.
  - [ ] Closed to new buyers.
  - [ ] Reason given to the publisher.
- **Test plan:** unit (withdrawal path), manual script (uphold a report and open the item as a past buyer).
- **Sources:** our design.
- **Baseline:** no rule covers a listing the marketplace withdraws after a report at commit 37105ab.
- **Arabic and RTL:** The reason line reads in the publisher's own direction.

### MKT-28602 A report about a listing that is already gone

- **Parent / sub-features:** child of MKT-28600, children MKT-28602.1 (the gone listing), MKT-28602.2 (the reader), MKT-28602.3 (limits)
- **What it does:** Takes a report about a listing the publisher already withdrew, and never tells the reader their report did nothing.
- **Rules and edge cases:**
  - 1. A report about a withdrawn listing is taken as any other, on the rule in MKT-28600.
  - 2. The app never tells the reader their report changed nothing, on the rule in MKT-28604.
  - 3. A reader who reports a gone listing sees the same plain line, on the rule in MKT-28602.
  - 4. The app never reopens a withdrawn listing to act on a report, on the rule in MKT-28602.
  - 5. A publisher who already withdrew sees no second withdrawal, on the rule in MKT-28601.
  - 6. The app never counts a report on a gone listing as a new case, on the rule in MKT-28604.
  - 7. A reader who opens the listing sees it gone as before, on the rule in MKT-5800.
- **Data:** the report and the listing.
- **API and events:** none.
- **UI:** the item page; states: listing gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-28600.
- **Acceptance:**
  - [ ] Report taken.
  - [ ] Same line shown.
  - [ ] Listing not reopened.
  - [ ] No second withdrawal.
  - [ ] Listing still gone.
- **Test plan:** unit (gone path), manual script (report a listing after the publisher withdrew it).
- **Sources:** our design.
- **Baseline:** no rule covers a report about a listing that is already gone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28603 A report a reader takes back

- **Parent / sub-features:** child of MKT-28600, children MKT-28603.1 (the take back), MKT-28603.2 (the reader), MKT-28603.3 (limits)
- **What it does:** Lets a reader take a report back before it is looked at, and never lets them take one back after a decision.
- **Rules and edge cases:**
  - 1. A reader can take a report back while it is still waiting, on the rule in MKT-28600.
  - 2. The app never lets a report be taken back after a decision, on the rule in MKT-28604.
  - 3. A reader who takes one back sees the listing as it was, on the rule in MKT-28603.
  - 4. The app never tells the publisher a report was taken back, on the rule in MKT-28603.
  - 5. A reader who reports again later sees a new report taken, on the rule in MKT-28600.
  - 6. The app never counts a taken back report as a refused one, on the rule in MKT-28604.
  - 7. A reader whose report was already decided sees the outcome kept, on the rule in MKT-28601.
- **Data:** the report and its own state.
- **API and events:** none.
- **UI:** the item page; states: report taken back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-28600.
- **Acceptance:**
  - [ ] Take back while waiting.
  - [ ] Not after a decision.
  - [ ] Listing as it was.
  - [ ] Publisher not told.
  - [ ] New report possible.
- **Test plan:** unit (take back path), manual script (report a listing and take it back).
- **Sources:** our design.
- **Baseline:** no rule covers a report a reader takes back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-28604 What a report never does

- **Parent / sub-features:** child of MKT-28600, children MKT-28604.1 (the limits), MKT-28604.2 (the reader), MKT-28604.3 (limits)
- **What it does:** Keeps a report a message to the marketplace, and never a review, a refund, or a way to reach the publisher.
- **Rules and edge cases:**
  - 1. A report never appears as a review of the item, on the rule in MKT-25800.
  - 2. A report never starts a refund, on the rule in MKT-22600.
  - 3. A report never reaches the publisher as a message, on the rule in MKT-27100.
  - 4. A report never changes the item's own price, on the rule in MKT-6000.
  - 5. A report never changes a reader's own licence, on the rule in MKT-16200.
  - 6. A report never changes what a search finds for the item before a decision, on the rule in MKT-28604.
  - 7. A report never changes the publisher's own account, on the rule in MKT-28604.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any report.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-28600.
- **Acceptance:**
  - [ ] Not a review.
  - [ ] No refund started.
  - [ ] Not a message to the publisher.
  - [ ] Price kept.
  - [ ] Search unchanged before a decision.
- **Test plan:** unit (no stored change beyond the report), manual script (report a listing and compare the item and the publisher's account).
- **Sources:** our design.
- **Baseline:** no rule covers what a report never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
