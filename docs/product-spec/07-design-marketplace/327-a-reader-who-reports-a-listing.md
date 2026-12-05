# 07.327 Design marketplace: a reader who reports a listing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a listing is MKT-26000, an item a user hides from their saved list is MKT-13700, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32700 A reader who reports a listing

- **Parent / sub-features:** child of MKT-26000, children MKT-32700.1 (the report), MKT-32700.2 (the reader), MKT-32700.3 (limits)
- **What it does:** Lets a reader report a listing they think breaks the marketplace's own rules, and never tells the publisher who reported it.
- **Rules and edge cases:**
  - 1. A reader reports a listing to the marketplace, on the rule in MKT-26000.
  - 2. The app never tells a publisher which reader reported them, on the rule in MKT-32704.
  - 3. A reader who reports picks one plain reason from a short list, on the rule in MKT-32700.
  - 4. The app never adds the reader's own words to the report without their yes, on the rule in MKT-32700.
  - 5. A publisher who is reported sees that a report exists, not who sent it, on the rule in MKT-32702.
  - 6. The app never counts a report as a withdrawal, on the rule in MKT-32704.
  - 7. A reader who reports twice sees one report kept, on the rule in MKT-32701.
- **Data:** the reader's own report.
- **API and events:** none.
- **UI:** the listing; states: reported.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Report with one reason.
  - [ ] No name to the publisher.
  - [ ] Reason from a list.
  - [ ] Words only on a yes.
  - [ ] Second report merges.
- **Test plan:** unit (report path), manual script (report a listing and check the publisher's view).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers reporting a listing.
- **Arabic and RTL:** The reasons read in the reader's own direction.

### MKT-32701 A report a reader takes back

- **Parent / sub-features:** child of MKT-32700, children MKT-32701.1 (the withdrawal), MKT-32701.2 (the reader), MKT-32701.3 (limits)
- **What it does:** Lets a reader take back a report they made, and says plainly when the marketplace already looked at it.
- **Rules and edge cases:**
  - 1. A reader takes back a report they made, on the rule in MKT-26000.
  - 2. The app never hides that a report was made from the marketplace's own record, on the rule in MKT-32704.
  - 3. A reader who takes it back sees one plain line when it is too late, on the rule in MKT-32701.
  - 4. The app never changes the publisher's own listing for a withdrawal, on the rule in MKT-32701.
  - 5. A publisher who was reported sees nothing of the withdrawal, on the rule in MKT-32700.
  - 6. The app never counts a withdrawal as a second report, on the rule in MKT-32704.
  - 7. A reader who reports again after a withdrawal sees a fresh report, on the rule in MKT-32701.
- **Data:** the reader's own report.
- **API and events:** none.
- **UI:** the listing; states: report withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32700.
- **Acceptance:**
  - [ ] Take back works.
  - [ ] Record kept.
  - [ ] Too late stated.
  - [ ] Listing unchanged.
  - [ ] Fresh report works.
- **Test plan:** unit (withdrawal path), manual script (report and take it back).
- **Sources:** our design.
- **Baseline:** no rule covers a report a reader takes back at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-32702 A publisher who is reported

- **Parent / sub-features:** child of MKT-32700, children MKT-32702.1 (the publisher), MKT-32702.2 (the reader), MKT-32702.3 (limits)
- **What it does:** Tells a publisher that a report exists and what it is about, and never tells them who sent it.
- **Rules and edge cases:**
  - 1. A publisher sees that a report exists and its own reason, on the rule in MKT-26000.
  - 2. The app never tells a publisher who sent a report, on the rule in MKT-32704.
  - 3. A publisher who sees it sees what they can do about it, on the rule in MKT-32702.
  - 4. The app never changes the listing for a report alone, on the rule in MKT-32702.
  - 5. A reader who reported sees nothing of the publisher's own view, on the rule in MKT-32700.
  - 6. The app never counts a report as a decision, on the rule in MKT-32704.
  - 7. A publisher who answers the report sees their own words kept, on the rule in MKT-32702.
- **Data:** the listing's own report.
- **API and events:** none.
- **UI:** the publisher's own page; states: reported.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32700.
- **Acceptance:**
  - [ ] Report shown.
  - [ ] No name.
  - [ ] Next step shown.
  - [ ] Listing unchanged.
  - [ ] Answer kept.
- **Test plan:** unit (publisher path), manual script (report a listing and open the publisher's view).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who is reported at commit 37105ab.
- **Arabic and RTL:** The reason reads in the publisher's own direction.

### MKT-32703 A report about a listing that was withdrawn

- **Parent / sub-features:** child of MKT-32700, children MKT-32703.1 (the withdrawn listing), MKT-32703.2 (the reader), MKT-32703.3 (limits)
- **What it does:** Takes a report about a withdrawn listing and says plainly that the listing is already gone.
- **Rules and edge cases:**
  - 1. A report about a withdrawn listing is still taken, on the rule in MKT-26000.
  - 2. The app never drops a report because the listing went, on the rule in MKT-32704.
  - 3. A reader who reports it sees one plain line that the listing is gone, on the rule in MKT-32703.
  - 4. The app never brings a withdrawn listing back for a report, on the rule in MKT-32703.
  - 5. A buyer who already holds a copy keeps it, on the rule in MKT-32700.
  - 6. The app never counts a report on a gone listing as a broken one, on the rule in MKT-32704.
  - 7. A reader who reports a listing that returns sees a fresh report, on the rule in MKT-32703.
- **Data:** the reader's own report.
- **API and events:** none.
- **UI:** the listing; states: gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32700.
- **Acceptance:**
  - [ ] Report taken.
  - [ ] Nothing dropped.
  - [ ] Line shown.
  - [ ] Nothing brought back.
  - [ ] Fresh report after a return.
- **Test plan:** unit (gone path), manual script (report a withdrawn listing).
- **Sources:** our design.
- **Baseline:** no rule covers a report about a listing that was withdrawn at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-32704 What a report never changes

- **Parent / sub-features:** child of MKT-32700, children MKT-32704.1 (the limits), MKT-32704.2 (the reader), MKT-32704.3 (limits)
- **What it does:** Keeps a report a reader's own message to the marketplace, and never a change to a listing, a price or a publisher's own record.
- **Rules and edge cases:**
  - 1. A report never changes a listing's own price, on the rule in MKT-25600.
  - 2. A report never changes the listing's own licence, on the rule in MKT-27800.
  - 3. A report never changes a publisher's own record of sales, on the rule in MKT-32704.
  - 4. A report never changes a reader's own purchases, on the rule in MKT-32704.
  - 5. A report never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A report never changes another reader's own saved list, on the rule in MKT-13700.
  - 7. A report never changes what the marketplace stores about a reader, on the rule in MKT-32704.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any report.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32700.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Sales kept.
  - [ ] Purchases kept.
  - [ ] Saved lists kept.
- **Test plan:** unit (no stored change), manual script (report a listing and compare it before and after).
- **Sources:** our design.
- **Baseline:** no rule covers what a report never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
