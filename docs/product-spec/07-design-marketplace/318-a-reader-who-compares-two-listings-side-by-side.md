# 07.318 Design marketplace: a reader who compares two listings side by side

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who compares two saved items is MKT-25800, a listing's own details are MKT-26000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31800 A reader who compares two listings side by side

- **Parent / sub-features:** child of MKT-25800, children MKT-31800.1 (the compare), MKT-31800.2 (the reader), MKT-31800.3 (limits)
- **What it does:** Shows two listings beside each other on the fields the reader picks, and never picks a winner for them.
- **Rules and edge cases:**
  - 1. A reader puts two listings beside each other, on the rule in MKT-25800.
  - 2. The app never marks one listing as better than the other, on the rule in MKT-31804.
  - 3. A reader who compares sees each field from both listings in its own words, on the rule in MKT-31800.
  - 4. The app never fills a field a listing leaves out, on the rule in MKT-31800.
  - 5. A reader who compares sees a field one listing lacks marked plainly, on the rule in MKT-31802.
  - 6. The app never counts a comparison as a purchase, on the rule in MKT-31804.
  - 7. A reader who closes it sees both listings where they were, on the rule in MKT-31801.
- **Data:** the two listings' own fields.
- **API and events:** none.
- **UI:** the listing; states: compared.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25800.
- **Acceptance:**
  - [ ] Two listings side by side.
  - [ ] No winner marked.
  - [ ] Fields in own words.
  - [ ] Missing field marked.
  - [ ] Both listings kept.
- **Test plan:** unit (compare path), manual script (compare two listings with different fields).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers two listings beside each other.
- **Arabic and RTL:** Each field reads in its own listing's direction.

### MKT-31801 A comparison the reader wants to keep

- **Parent / sub-features:** child of MKT-31800, children MKT-31801.1 (the keep), MKT-31801.2 (the reader), MKT-31801.3 (limits)
- **What it does:** Lets a reader keep a comparison as their own view of two listings, and never shows it to a publisher.
- **Rules and edge cases:**
  - 1. A reader keeps a comparison as their own, on the rule in MKT-25800.
  - 2. The app never shows a publisher that a reader compared their listing, on the rule in MKT-31804.
  - 3. A reader who keeps it sees it again where they left it, on the rule in MKT-31801.
  - 4. The app never changes either listing for a kept comparison, on the rule in MKT-31801.
  - 5. A reader who removes it sees both listings kept, on the rule in MKT-31800.
  - 6. The app never counts a kept comparison as a saved item, on the rule in MKT-31804.
  - 7. A reader who shares it with another reader sees only the two listings' own words, on the rule in MKT-31801.
- **Data:** the reader's own comparison.
- **API and events:** none.
- **UI:** the listing; states: comparison kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31800.
- **Acceptance:**
  - [ ] Kept for the reader.
  - [ ] Publisher sees nothing.
  - [ ] Restored where left.
  - [ ] Listings unchanged.
  - [ ] Removal works.
- **Test plan:** unit (keep path), manual script (keep a comparison and reopen it).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison a reader keeps at commit 37105ab.
- **Arabic and RTL:** Direction follows each listing's own text.

### MKT-31802 A field only one of the two listings has

- **Parent / sub-features:** child of MKT-31800, children MKT-31802.1 (the gap), MKT-31802.2 (the reader), MKT-31802.3 (limits)
- **What it does:** Marks a field only one listing has as not given, and never copies the other listing's value into the gap.
- **Rules and edge cases:**
  - 1. A field only one listing has shows as not given on the other side, on the rule in MKT-31800.
  - 2. The app never copies a value across from the other listing, on the rule in MKT-31804.
  - 3. A reader who sees the gap can open that listing and read its own page, on the rule in MKT-31802.
  - 4. The app never guesses a value for a listing that left it out, on the rule in MKT-31802.
  - 5. A reader sees the gap the same after a reload, on the rule in MKT-31800.
  - 6. The app never counts a gap as a flaw in the listing, on the rule in MKT-31804.
  - 7. A publisher who later adds the field sees it in the comparison, on the rule in MKT-31802.
- **Data:** the two listings' own fields.
- **API and events:** none.
- **UI:** the comparison; states: field missing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31800.
- **Acceptance:**
  - [ ] Gap marked.
  - [ ] Nothing copied.
  - [ ] Listing readable.
  - [ ] Nothing guessed.
  - [ ] Field appears later.
- **Test plan:** unit (gap path), manual script (compare a listing with a field and one without).
- **Sources:** our design.
- **Baseline:** no rule covers a field only one of two listings has at commit 37105ab.
- **Arabic and RTL:** The mark reads in the reader's own direction.

### MKT-31803 A comparison where one listing was withdrawn

- **Parent / sub-features:** child of MKT-31800, children MKT-31803.1 (the withdrawal), MKT-31803.2 (the reader), MKT-31803.3 (limits)
- **What it does:** Says plainly when one of two compared listings was withdrawn, and never drops the other from the comparison.
- **Rules and edge cases:**
  - 1. A withdrawn listing says so in the comparison in one plain line, on the rule in MKT-31800.
  - 2. The app never drops the other listing from the comparison, on the rule in MKT-31804.
  - 3. A reader who sees the line can still read the other listing's own fields, on the rule in MKT-31803.
  - 4. The app never keeps a withdrawn listing's own buy button live, on the rule in MKT-31803.
  - 5. A reader who already bought the withdrawn listing keeps their own copy, on the rule in MKT-31800.
  - 6. The app never counts a withdrawal as a refund, on the rule in MKT-31804.
  - 7. A reader who replaces the withdrawn listing sees a fresh comparison, on the rule in MKT-31803.
- **Data:** the two listings' own fields.
- **API and events:** none.
- **UI:** the comparison; states: one withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31800.
- **Acceptance:**
  - [ ] Withdrawal stated.
  - [ ] Other listing kept.
  - [ ] Fields readable.
  - [ ] No live buy button.
  - [ ] Own copy kept.
- **Test plan:** unit (withdrawal path), manual script (withdraw one of two compared listings).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison where one listing was withdrawn at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-31804 What a comparison never changes

- **Parent / sub-features:** child of MKT-31800, children MKT-31804.1 (the limits), MKT-31804.2 (the reader), MKT-31804.3 (limits)
- **What it does:** Keeps a comparison a reader's own view, and never a change to a listing, a price or a publisher's own record.
- **Rules and edge cases:**
  - 1. A comparison never changes a listing's own price, on the rule in MKT-25600.
  - 2. A comparison never changes a listing's own licence, on the rule in MKT-27800.
  - 3. A comparison never changes a reader's own purchase, on the rule in MKT-31804.
  - 4. A comparison never changes a publisher's own record of a sale, on the rule in MKT-31804.
  - 5. A comparison never changes what a search finds about an item, on the rule in MKT-28900.
  - 6. A comparison never changes another reader's own view, on the rule in MKT-31804.
  - 7. A comparison never changes what the marketplace stores about a reader, on the rule in MKT-31804.
- **Data:** none.
- **API and events:** none.
- **UI:** the comparison; states: any comparison.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31800.
- **Acceptance:**
  - [ ] Prices kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Publisher records kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (compare two listings and compare them again after a reload).
- **Sources:** our design.
- **Baseline:** no rule covers what a comparison never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
