# 07.181 Design marketplace: a reader who reports a listing

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page that states how review works is MKT-3400 and the decision and what it means is MKT-6100. Item state is read through `packages/core/src/plugin.ts`.

### MKT-18100 A reader who reports a listing

- **Parent / sub-features:** child of MKT-3400, children MKT-18100.1 (the report), MKT-18100.2 (the listing), MKT-18100.3 (limits)
- **What it does:** Takes a reader's report without promising an outcome or naming anyone.
- **Rules and edge cases:**
  - 1. A report from a reader is recorded with the listing it names and the app never shows who reported it to anyone.
  - 2. The app shows one line saying the report was taken and the app never states what will happen next.
  - 3. The app never removes a listing for a report alone, on the rule in MKT-9900.
  - 4. The app never tells the publisher who reported their item.
  - 5. The app keeps the reader's own place on the listing after a report.
  - 6. The app never asks the reader to write a reason beyond one field they may leave empty.
  - 7. A reader who reports the same listing twice has one report recorded.
- **Data:** the report and the listing it names.
- **API and events:** none.
- **UI:** the item page; states: reported.
- **Repo placement:** `packages/core/src/plugin.ts`, report path (path unknown at 37105ab).
- **Dependencies:** MKT-3400, MKT-9900.
- **Acceptance:**
  - [ ] Report recorded.
  - [ ] One line shown.
  - [ ] Listing not removed.
  - [ ] Publisher not told.
  - [ ] Second report counted once.
- **Test plan:** unit (report storage), manual script (report a listing and reopen it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's state at commit 37105ab and no rule covers a reader's report.
- **Arabic and RTL:** The reason field follows the reader's own direction.

### MKT-18101 A report about a listing that copies another

- **Parent / sub-features:** child of MKT-18100, children MKT-18101.1 (the copy), MKT-18101.2 (the pair), MKT-18101.3 (limits)
- **What it does:** Keeps a report about a copy from deciding on its own which listing is the copy.
- **Rules and edge cases:**
  - 1. A report that names a copied listing records both listings and the app never marks either as the copy, on the rule in MKT-10500.
  - 2. The app keeps both listings readable while the report stands.
  - 3. The app never hides the reported listing from results.
  - 4. The app never tells either publisher about the other.
  - 5. The app keeps a reader's saved item saved, on the rule in MKT-9500.
  - 6. The app never shows a line about a copy on either page.
  - 7. A reader who reports both listings has one report recorded for the pair.
- **Data:** the report and both listings.
- **API and events:** none.
- **UI:** the item page; states: reported as a copy.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18100, MKT-10500, MKT-9500.
- **Acceptance:**
  - [ ] Both listings recorded.
  - [ ] Neither marked.
  - [ ] Both readable.
  - [ ] Saved item kept.
  - [ ] One report for the pair.
- **Test plan:** unit (report on a pair), manual script (report one of two similar listings).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a report about a copied listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18102 A reader who reports the same listing many times

- **Parent / sub-features:** child of MKT-18100, children MKT-18102.1 (the repeats), MKT-18102.2 (the reader), MKT-18102.3 (limits)
- **What it does:** Keeps repeated reports from piling up or changing what a reader sees.
- **Rules and edge cases:**
  - 1. A reader who reports one listing many times has one report recorded and the app never adds a second.
  - 2. The app never blocks a reader from reporting another listing.
  - 3. The app never shows a line about a report already taken.
  - 4. The app never counts reports to rank a listing down, on the rule in MKT-9400.
  - 5. The app keeps the reader's own place on the listing each time.
  - 6. The app never tells a reader how many reports a listing has.
  - 7. A reader who reports a listing they already reported sees the same line as the first time.
- **Data:** the reader's own reports.
- **API and events:** none.
- **UI:** the item page; states: reported twice.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18100, MKT-9400.
- **Acceptance:**
  - [ ] One report recorded.
  - [ ] Other listings reportable.
  - [ ] No ranking change.
  - [ ] Same line twice.
  - [ ] No count shown.
- **Test plan:** unit (repeat report), manual script (report one listing three times).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers repeated reports on one listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18103 A publisher's own listing after a report

- **Parent / sub-features:** child of MKT-18100, children MKT-18103.1 (the publisher), MKT-18103.2 (the listing), MKT-18103.3 (limits)
- **What it does:** Keeps a publisher from learning who reported them or why.
- **Rules and edge cases:**
  - 1. A publisher whose listing was reported sees the listing as before and the app never shows a report on it.
  - 2. The app never shows the publisher a count of reports.
  - 3. The app never shows a reader's reason to a publisher.
  - 4. The app keeps the publisher able to edit and withdraw their own listing, on the rule in MKT-9900.
  - 5. The app never asks the publisher to answer a report.
  - 6. The app never shows a line about a report in the publisher's own record, on the rule in MKT-4700.
  - 7. A listing withdrawn by its publisher keeps the report closed with it.
- **Data:** none.
- **API and events:** none.
- **UI:** the publisher page; states: after a report.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18100, MKT-9900, MKT-4700.
- **Acceptance:**
  - [ ] Listing unchanged for the publisher.
  - [ ] No count shown.
  - [ ] No reason shown.
  - [ ] Editing still possible.
  - [ ] Report closed on withdrawal.
- **Test plan:** unit (publisher view after a report), manual script (report a listing and open it as its publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a publisher's view after a report at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18104 What a report never does

- **Parent / sub-features:** child of MKT-18100, children MKT-18104.1 (no removal), MKT-18104.2 (no naming), MKT-18104.3 (limits)
- **What it does:** Keeps a report from removing a listing, naming a reader or reaching another service.
- **Rules and edge cases:**
  - 1. A report never removes a listing and the app never hides one for a report alone.
  - 2. The app never shows a reporter's name or account to a publisher.
  - 3. The app never reports what a reader reported to another service.
  - 4. The app never counts a report as a review, on the rule in MKT-6100.
  - 5. The app never asks a reader to report a listing on its own.
  - 6. The app never blocks a reader from installing a reported listing.
  - 7. The help states in one sentence that a report is taken and does not change the listing.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18100, MKT-6100.
- **Acceptance:**
  - [ ] Listing kept.
  - [ ] No name shown.
  - [ ] Nothing sent out.
  - [ ] Not counted as a review.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (report a listing and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a report may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
