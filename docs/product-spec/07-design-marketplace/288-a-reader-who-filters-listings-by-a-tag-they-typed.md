# 07.288 Design marketplace: a reader who filters listings by a tag they typed

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Categories and taxonomy is MKT-2700, a category renamed is MKT-15600, and listings live in `packages/db/src/repos/canvas.ts`.

### MKT-28800 A reader who filters listings by a tag they typed

- **Parent / sub-features:** child of MKT-2700, children MKT-28800.1 (the tag), MKT-28800.2 (the reader), MKT-28800.3 (limits)
- **What it does:** Narrows listings to a tag the reader typed, and never invents a tag the marketplace does not have.
- **Rules and edge cases:**
  - 1. A typed tag narrows listings to that tag only, on the rule in MKT-2700.
  - 2. The app never invents a tag the marketplace does not have, on the rule in MKT-28804.
  - 3. A reader who types a tag sees how many listings carry it, on the rule in MKT-28800.
  - 4. The app never matches a tag by its own spelling alone when a close one exists, on the rule in MKT-28801.
  - 5. A reader who types a tag no listing carries sees an empty result with one plain line, on the rule in MKT-28802.
  - 6. The app never counts a typed tag as a saved filter, on the rule in MKT-28804.
  - 7. A reader who clears the tag sees the full list again, on the rule in MKT-28800.
- **Data:** the listing's own tags.
- **API and events:** none.
- **UI:** the listing search; states: tag filter.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own tags.
- **Dependencies:** MKT-2700.
- **Acceptance:**
  - [ ] Narrows to the tag.
  - [ ] Nothing invented.
  - [ ] Count shown.
  - [ ] Empty result stated.
  - [ ] Clears back to all.
- **Test plan:** unit (tag path), manual script (filter by a tag and clear it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the listing's own tags at commit 37105ab and no rule covers filtering by a typed tag.
- **Arabic and RTL:** A typed tag reads in the reader's own direction, and listings' own names in theirs.

### MKT-28801 A tag the reader spells nearly right

- **Parent / sub-features:** child of MKT-28800, children MKT-28801.1 (the near tag), MKT-28801.2 (the reader), MKT-28801.3 (limits)
- **What it does:** Offers the closest tag when a reader's spelling misses, and never silently swaps in a tag they did not type.
- **Rules and edge cases:**
  - 1. A near miss offers the closest tag in one line, on the rule in MKT-28800.
  - 2. The app never swaps in a tag the reader did not type without saying so, on the rule in MKT-28804.
  - 3. A reader who takes the offer sees the listings for that tag, on the rule in MKT-28801.
  - 4. The app never offers more than three close tags, on the rule in MKT-28801.
  - 5. A reader who ignores the offer sees results for their own spelling, on the rule in MKT-28800.
  - 6. The app never counts an offered tag as one the reader chose, on the rule in MKT-28804.
  - 7. A reader who types a tag with a space in it sees it offered whole, on the rule in MKT-28801.
- **Data:** the listing's own tags.
- **API and events:** none.
- **UI:** the listing search; states: near miss.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own tags.
- **Dependencies:** MKT-28800.
- **Acceptance:**
  - [ ] Closest tag offered.
  - [ ] Nothing swapped silently.
  - [ ] Results on taking it.
  - [ ] At most three offered.
  - [ ] Own spelling kept.
- **Test plan:** unit (near miss path), manual script (type a tag with one letter wrong).
- **Sources:** our design.
- **Baseline:** no rule covers a tag the reader spells nearly right at commit 37105ab.
- **Arabic and RTL:** Offered tags read in the reader's own direction.

### MKT-28802 A tag that sits under another tag

- **Parent / sub-features:** child of MKT-28800, children MKT-28802.1 (the parent tag), MKT-28802.2 (the reader), MKT-28802.3 (limits)
- **What it does:** Shows a reader which tags sit under the one they typed, and never mixes their listings into it unasked.
- **Rules and edge cases:**
  - 1. A tag with tags under it names them in one line, on the rule in MKT-2700.
  - 2. The app never mixes a child tag's own listings into the parent's results unasked, on the rule in MKT-28804.
  - 3. A reader who takes a child tag sees only its listings, on the rule in MKT-28802.
  - 4. The app never hides a child tag from the reader, on the rule in MKT-28802.
  - 5. A reader who asks for the parent's own listings sees them alone, on the rule in MKT-28800.
  - 6. The app never counts a child tag as a separate category, on the rule in MKT-15600.
  - 7. A reader who removes a tag that was renamed sees the new name offered, on the rule in MKT-15600.
- **Data:** the listing's own tags and their parents.
- **API and events:** none.
- **UI:** the listing search; states: parent tag.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own tags.
- **Dependencies:** MKT-28800.
- **Acceptance:**
  - [ ] Children named.
  - [ ] Nothing mixed in.
  - [ ] Child tag alone works.
  - [ ] Nothing hidden.
  - [ ] Renamed tag offered.
- **Test plan:** unit (parent path), manual script (filter by a parent tag and then a child tag).
- **Sources:** our design.
- **Baseline:** no rule covers a tag that sits under another tag at commit 37105ab.
- **Arabic and RTL:** Direction follows each tag's own text.

### MKT-28803 A tag the reader keeps for later

- **Parent / sub-features:** child of MKT-28800, children MKT-28803.1 (the kept tag), MKT-28803.2 (the reader), MKT-28803.3 (limits)
- **What it does:** Lets a reader keep a tag they use often, and never turns that into a subscription to its listings.
- **Rules and edge cases:**
  - 1. A kept tag sits in the reader's own filters, on the rule in MKT-28800.
  - 2. The app never sends a reader notices about a kept tag, on the rule in MKT-28804.
  - 3. A reader who keeps a tag sees it in their own list on the next visit, on the rule in MKT-28803.
  - 4. The app never counts a kept tag as a collection, on the rule in MKT-1500.
  - 5. A reader who removes a kept tag sees the listings as any other, on the rule in MKT-28803.
  - 6. The app never shares a reader's own kept tags with anyone, on the rule in MKT-28804.
  - 7. A reader whose kept tag is renamed sees the new name in their own list, on the rule in MKT-15600.
- **Data:** the reader's own kept tags.
- **API and events:** none.
- **UI:** the listing search; states: kept tag.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own tags.
- **Dependencies:** MKT-28800.
- **Acceptance:**
  - [ ] Kept in the reader's list.
  - [ ] No notices.
  - [ ] There on the next visit.
  - [ ] Not a collection.
  - [ ] Not shared.
- **Test plan:** unit (keep path), manual script (keep a tag and open the marketplace again).
- **Sources:** our design.
- **Baseline:** no rule covers a tag the reader keeps for later at commit 37105ab.
- **Arabic and RTL:** Direction follows each tag's own text.

### MKT-28804 What a tag filter never changes

- **Parent / sub-features:** child of MKT-28800, children MKT-28804.1 (the limits), MKT-28804.2 (the reader), MKT-28804.3 (limits)
- **What it does:** Keeps a tag filter a way of narrowing a list, and never a change to the listings or to what a publisher set.
- **Rules and edge cases:**
  - 1. A tag filter never changes a listing's own tags, on the rule in MKT-2700.
  - 2. A tag filter never changes a listing's own price, on the rule in MKT-6000.
  - 3. A tag filter never changes the order listings appear in for other readers, on the rule in MKT-28804.
  - 4. A tag filter never changes what a search finds, on the rule in MKT-28804.
  - 5. A tag filter never changes a publisher's own listing text, on the rule in MKT-15600.
  - 6. A tag filter never changes the reader's own saved items, on the rule in MKT-28804.
  - 7. A tag filter never changes what the app stores about the reader, on the rule in MKT-28804.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing search; states: any tag filter.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own tags.
- **Dependencies:** MKT-28800.
- **Acceptance:**
  - [ ] Tags kept.
  - [ ] Price kept.
  - [ ] Other readers' order kept.
  - [ ] Search unchanged.
  - [ ] Saved items kept.
- **Test plan:** unit (no stored change), manual script (filter by a tag and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a tag filter never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
