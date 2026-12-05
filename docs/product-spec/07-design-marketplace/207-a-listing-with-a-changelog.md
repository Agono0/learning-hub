# 07.207 Design marketplace: a listing with a changelog

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's description is MKT-5000, an item built for a later app version is MKT-11000, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-20700 A listing with a changelog

- **Parent / sub-features:** child of MKT-5000, children MKT-20700.1 (the changelog), MKT-20700.2 (the reader), MKT-20700.3 (limits)
- **What it does:** Shows a reader what changed between versions, and never lets the changelog stand in for the listing's description.
- **Rules and edge cases:**
  - 1. A changelog sits under the description and the app never puts it in the description's place.
  - 2. The app never shows a changelog for an item with one version.
  - 3. Each entry carries the version it belongs to and the app never shows an entry with no version, on the rule in MKT-11003.
  - 4. The app never edits the publisher's own words.
  - 5. The app never shows the changelog on the item's own page in place of the listing's page.
  - 6. The app never shows a reader a changelog for a version they cannot install, on the rule in MKT-11000.
  - 7. The app never counts a changelog entry as a review, on the rule in MKT-17600.
- **Data:** the listing's own changelog text.
- **API and events:** none.
- **UI:** the listing; states: with a changelog, without.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-5000.
- **Acceptance:**
  - [ ] Under the description.
  - [ ] Version on each entry.
  - [ ] Words unchanged.
  - [ ] Listing page kept.
  - [ ] Not counted as a review.
- **Test plan:** unit (changelog shown), manual script (open a listing with three versions).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's record at commit 37105ab and no rule covers a changelog.
- **Arabic and RTL:** Version numbers stay in Latin digits inside a right to left changelog.

### MKT-20701 A changelog entry for a version the reader cannot read

- **Parent / sub-features:** child of MKT-20700, children MKT-20701.1 (the entry), MKT-20701.2 (the reader), MKT-20701.3 (limits)
- **What it does:** Keeps a version number readable when it cannot be read as one, and never guesses at the order of two versions.
- **Rules and edge cases:**
  - 1. A version number the app cannot read shows as the publisher typed it and the app never renumbers it.
  - 2. The app never puts an entry in an order it cannot work out and keeps the publisher's own order, on the rule in MKT-11002.
  - 3. The app never hides an entry whose version it cannot read.
  - 4. The app never shows the reader a warning about an unreadable version.
  - 5. The app never treats an unreadable version as newer than the one the reader has.
  - 6. A name whose number looks like a version is not treated as one, on the rule in MKT-18702.
  - 7. The app never blocks an install because the changelog holds an unreadable version.
- **Data:** the listing's own changelog text.
- **API and events:** none.
- **UI:** the listing; states: readable versions, unreadable versions.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20700.
- **Acceptance:**
  - [ ] Typed number shown.
  - [ ] Publisher order kept.
  - [ ] Entry shown.
  - [ ] No warning.
  - [ ] Install allowed.
- **Test plan:** unit (unreadable version), manual script (open a listing whose changelog holds a date as a version).
- **Sources:** our design.
- **Baseline:** no rule covers an unreadable version in a changelog at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20702 A changelog the publisher edits after publishing

- **Parent / sub-features:** child of MKT-20700, children MKT-20702.1 (the edit), MKT-20702.2 (the reader), MKT-20702.3 (limits)
- **What it does:** Lets a publisher fix a changelog entry, and never shows a reader a version's entry as it was before the fix.
- **Rules and edge cases:**
  - 1. An edit replaces the entry and the app never keeps two versions of the same entry in front of a reader.
  - 2. The app never changes the version the entry belongs to, on the rule in MKT-20700.
  - 3. A reader who is reading the listing sees the entry as it was when they opened it and the app never swaps the words under them.
  - 4. The app never tells a reader that an entry was fixed.
  - 5. The app never counts the edit as a new version of the item, on the rule in MKT-11000.
  - 6. The app never shows an entry the publisher deleted.
  - 7. The edit is saved with the listing and the app never keeps a draft of it, on the rule in MKT-20900.
- **Data:** the listing's own changelog text.
- **API and events:** none.
- **UI:** the listing; states: before an edit, after.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20700.
- **Acceptance:**
  - [ ] One entry shown.
  - [ ] Version kept.
  - [ ] Reader's copy stable.
  - [ ] Nothing told.
  - [ ] Not a new version.
- **Test plan:** unit (edit an entry), manual script (fix an entry while a listing page is open).
- **Sources:** our design.
- **Baseline:** no rule covers editing a changelog entry at commit 37105ab.
- **Arabic and RTL:** The edited entry keeps the reader's direction.

### MKT-20703 A changelog longer than the listing

- **Parent / sub-features:** child of MKT-20700, children MKT-20703.1 (the length), MKT-20703.2 (the reader), MKT-20703.3 (limits)
- **What it does:** Keeps a long changelog from pushing the listing's own content off the page, and never hides an entry the reader came for.
- **Rules and edge cases:**
  - 1. A changelog longer than the listing's description opens closed and the app never shows it all at once, on the rule in DSG-21104.
  - 2. The app never cuts an entry short in the closed view.
  - 3. A reader who opens the changelog sees every entry in the publisher's own order.
  - 4. The app never puts the changelog above the description, on the rule in MKT-20700.
  - 5. The app never loads the whole changelog before the listing's own description.
  - 6. The app never shows a reader a count of entries as a sign the item is old.
  - 7. The app never moves the reader's place on the listing page when the changelog opens.
- **Data:** the listing's own changelog text.
- **API and events:** none.
- **UI:** the listing; states: closed, open.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20700.
- **Acceptance:**
  - [ ] Opens closed.
  - [ ] Entries whole.
  - [ ] Order kept.
  - [ ] Description first.
  - [ ] Place kept.
- **Test plan:** unit (long changelog), manual script (open a listing with forty versions).
- **Sources:** our design.
- **Baseline:** no rule covers a changelog longer than the listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20704 What a changelog never claims

- **Parent / sub-features:** child of MKT-20700, children MKT-20704.1 (the words), MKT-20704.2 (the reader), MKT-20704.3 (limits)
- **What it does:** Keeps a changelog a record of what the publisher says changed, and never turns it into a promise the app enforces.
- **Rules and edge cases:**
  - 1. A changelog never makes the app check that a version holds what its entry says.
  - 2. A changelog never appears as a licence line, on the rule in MKT-9100.
  - 3. A changelog never changes an item's own price, on the rule in MKT-6000.
  - 4. A changelog never shows a reader a date the app made up and keeps only the date the publisher typed.
  - 5. A changelog never appears in a review or in the item's own rating, on the rule in MKT-17600.
  - 6. A changelog never reaches a reader who has not opened the listing.
  - 7. A changelog never survives a withdrawal as a separate page, on the rule in MKT-9900.
- **Data:** the listing's own changelog text.
- **API and events:** none.
- **UI:** the listing; states: any changelog.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's record.
- **Dependencies:** MKT-20700.
- **Acceptance:**
  - [ ] Nothing checked.
  - [ ] Not a licence line.
  - [ ] No price change.
  - [ ] No made-up date.
  - [ ] Not in reviews.
- **Test plan:** unit (changelog claims ignored), manual script (read a changelog whose entry promises a fix).
- **Sources:** our design.
- **Baseline:** no rule covers what a changelog never claims at commit 37105ab.
- **Arabic and RTL:** Direction independent.
