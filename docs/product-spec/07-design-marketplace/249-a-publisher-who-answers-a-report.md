# 07.249 Design marketplace: a publisher who answers a report about their listing

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who reports a listing is MKT-181, reporting a listing is MKT-11200, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24900 A publisher who answers a report about their listing

- **Parent / sub-features:** child of MKT-11200, children MKT-24900.1 (the answer), MKT-24900.2 (the publisher), MKT-24900.3 (limits)
- **What it does:** Lets a publisher say what they did about a report, and never lets their own answer close the report.
- **Rules and edge cases:**
  - 1. A publisher writes one answer to a report, on the rule in MKT-11200.
  - 2. The app never closes a report because the publisher answered, on the rule in MKT-24903.
  - 3. A publisher who answers sees the report's own state as open until a person looks, on the rule in MKT-20700.
  - 4. The app never tells the publisher who reported, on the rule in MKT-20701.
  - 5. A publisher who answers twice has one answer on the report, on the rule in MKT-24900.
  - 6. The app never shows a publisher's own answer as a fact the marketplace checked, on the rule in MKT-24904.
  - 7. A report about a listing the publisher withdrew shows as gone, on the rule in MKT-24500.
- **Data:** the report and the publisher's own answer.
- **API and events:** none.
- **UI:** the listing; states: answered.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-11200.
- **Acceptance:**
  - [ ] One answer.
  - [ ] Report stays open.
  - [ ] Reporter not named.
  - [ ] Answer not called checked.
  - [ ] Withdrawn shows gone.
- **Test plan:** unit (answer stored), manual script (answer a report as a publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own record at commit 37105ab and no rule covers a publisher's answer to a report.
- **Arabic and RTL:** The answer follows the page's own direction.

### MKT-24901 An answer the reporting reader reads

- **Parent / sub-features:** child of MKT-24900, children MKT-24901.1 (the reader), MKT-24901.2 (the publisher), MKT-24901.3 (limits)
- **What it does:** Shows the reporting reader what the publisher said, and never the publisher's own note to the marketplace's staff.
- **Rules and edge cases:**
  - 1. A reporting reader reads the publisher's own answer on the listing, on the rule in MKT-24900.
  - 2. The app never shows the reader anything the publisher wrote to the staff, on the rule in MKT-24904.
  - 3. A reader who reads an answer sees the report's own state beside it, on the rule in MKT-20700.
  - 4. The app never tells the reader the answer settles their report, on the rule in MKT-24903.
  - 5. A reader who reads an answer can report the same listing again only for a new reason, on the rule in MKT-20702.
  - 6. The app never shows the answer to a reader who did not report, on the rule in MKT-24902.
  - 7. A reader whose report was closed sees the answer stay on the listing, on the rule in MKT-24901.
- **Data:** the report and the publisher's own answer.
- **API and events:** none.
- **UI:** the listing; states: answer read.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-24900.
- **Acceptance:**
  - [ ] Answer visible.
  - [ ] Staff notes hidden.
  - [ ] State shown.
  - [ ] Not called settled.
  - [ ] Others do not see it.
- **Test plan:** unit (reader view), manual script (report a listing and read the answer).
- **Sources:** our design.
- **Baseline:** no rule covers an answer the reporting reader reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24902 An answer on a report about a screenshot

- **Parent / sub-features:** child of MKT-24900, children MKT-24902.1 (the screenshot), MKT-24902.2 (the publisher), MKT-24902.3 (limits)
- **What it does:** Lets a publisher answer a report about a screenshot by replacing it, and never leaves the old screenshot on the listing.
- **Rules and edge cases:**
  - 1. A publisher answers a screenshot report by removing the screenshot, on the rule in MKT-24900.
  - 2. The app never keeps a removed screenshot on the listing after the answer, on the rule in MKT-8700.
  - 3. A publisher who replaces a screenshot shows the new one with the same answer, on the rule in MKT-11800.
  - 4. The app never counts a removed screenshot as a closed report, on the rule in MKT-24903.
  - 5. A publisher who answers a screenshot report and changes nothing leaves the report open, on the rule in MKT-20700.
  - 6. The app never tells the reporting reader that the screenshot changed unless they look, on the rule in MKT-24901.
  - 7. A report about a screenshot that no longer matches the item shows the current one, on the rule in MKT-19000.
- **Data:** the report and the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: screenshot answered.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-24900.
- **Acceptance:**
  - [ ] Removed screenshot gone.
  - [ ] New one shown.
  - [ ] Report still open.
  - [ ] Nothing said to the reporter.
  - [ ] Current screenshot shown.
- **Test plan:** unit (screenshot answer), manual script (report a screenshot and answer it).
- **Sources:** our design.
- **Baseline:** no rule covers an answer on a report about a screenshot at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24903 An answer that changes nothing

- **Parent / sub-features:** child of MKT-24900, children MKT-24903.1 (the no change), MKT-24903.2 (the publisher), MKT-24903.3 (limits)
- **What it does:** Lets a publisher say they will change nothing and keeps the report open, and never punishes them for saying so.
- **Rules and edge cases:**
  - 1. A publisher answers that they will change nothing and the report stays open, on the rule in MKT-24900.
  - 2. The app never closes a report because the publisher said nothing would change, on the rule in MKT-11200.
  - 3. A person who looks at the report decides, and the publisher's own answer is one thing they read, on the rule in MKT-20700.
  - 4. The app never takes a listing down because a publisher answered that way, on the rule in MKT-24500.
  - 5. A publisher who says nothing at all and one who says they will change nothing show the same state to the reader, on the rule in MKT-24901.
  - 6. The app never counts the answer as a refusal to cooperate, on the rule in MKT-24904.
  - 7. A publisher who changes something later writes a second answer, on the rule in MKT-24900.
- **Data:** the report and the publisher's own answer.
- **API and events:** none.
- **UI:** the listing; states: no change.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-24900.
- **Acceptance:**
  - [ ] Report open.
  - [ ] Listing stays.
  - [ ] Same state as silence.
  - [ ] Not a refusal.
  - [ ] Second answer allowed.
- **Test plan:** unit (no change answer), manual script (answer a report with no change).
- **Sources:** our design.
- **Baseline:** no rule covers an answer that changes nothing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24904 What an answer to a report never changes

- **Parent / sub-features:** child of MKT-24900, children MKT-24904.1 (the limits), MKT-24904.2 (the publisher), MKT-24904.3 (limits)
- **What it does:** Keeps an answer a publisher's own words, and never a change to the report's own state, an item's own record, or another reader's view.
- **Rules and edge cases:**
  - 1. An answer never changes the report's own state, on the rule in MKT-20700.
  - 2. An answer never changes an item's own price or version, on the rule in MKT-11000.
  - 3. An answer never changes the publisher's own mark, on the rule in MKT-24100.
  - 4. An answer never changes another listing's own reports, on the rule in MKT-11200.
  - 5. An answer never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 6. An answer never reaches a reader who did not report, on the rule in MKT-24901.
  - 7. An answer never changes what a search finds, on the rule in MKT-19900.
- **Data:** the publisher's own answer.
- **API and events:** none.
- **UI:** the listing; states: any answer.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-24900.
- **Acceptance:**
  - [ ] State untouched.
  - [ ] Item untouched.
  - [ ] Mark untouched.
  - [ ] Reviews untouched.
  - [ ] Search unchanged.
- **Test plan:** unit (answer has no other effect), manual script (answer a report and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what an answer to a report never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
