# 07.230 Design marketplace: a reader's own note on a listing

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A saved item is MKT-19200, a review is MKT-17600, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-23000 A reader's own note on a listing

- **Parent / sub-features:** child of MKT-19200, children MKT-23000.1 (the note), MKT-23000.2 (the reader), MKT-23000.3 (limits)
- **What it does:** Lets a reader keep their own note beside a listing they saved, and never shows it to the publisher or to other readers.
- **Rules and edge cases:**
  - 1. A note stays with the reader and the app never shows it to the publisher or to anyone else, on the rule in MKT-19200.
  - 2. The app never counts a note as a review or a rating, on the rule in MKT-17600.
  - 3. A reader who writes a note finds it when they open the listing again.
  - 4. The app never puts a note in a search result or in a listing's own figure.
  - 5. A note the reader writes in another language shows as written, on the rule in MKT-21500.
  - 6. The app never shares a note when the reader shares the listing, on the rule in MKT-8600.
  - 7. A note the reader deletes is gone and the app never keeps a copy.
- **Data:** the reader's own note for this listing.
- **API and events:** none.
- **UI:** the listing; states: with a note.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing; the reader's own note in `apps/web/src/lib/query-keys.ts`.
- **Dependencies:** MKT-19200.
- **Acceptance:**
  - [ ] Note private.
  - [ ] Not a review.
  - [ ] Shown on return.
  - [ ] Not in results.
  - [ ] Deleted is gone.
- **Test plan:** unit (note stored), manual script (write a note and open the listing as another account).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing at commit 37105ab and no rule covers a reader's own note.
- **Arabic and RTL:** The note keeps its own direction.

### MKT-23001 A note the reader shares

- **Parent / sub-features:** child of MKT-23000, children MKT-23001.1 (the share), MKT-23001.2 (the reader), MKT-23001.3 (limits)
- **What it does:** Lets a reader show one note to one person, and never shows the rest of their notes.
- **Rules and edge cases:**
  - 1. A shared note shows that one note and the listing it belongs to, on the rule in MKT-23000.
  - 2. The app never shares the reader's other notes, on the rule in MKT-23000.
  - 3. A person who opens a shared note cannot change it.
  - 4. The app never shows the reader's own name to the person unless the reader asks.
  - 5. A note shared from a listing that is later withdrawn still shows the note and says the listing is gone, on the rule in MKT-23002.
  - 6. The app never keeps a shared note after the reader deletes it.
  - 7. A reader who shares the same note twice sends one link.
- **Data:** the reader's own note.
- **API and events:** none.
- **UI:** the listing; states: note shared.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-23000.
- **Acceptance:**
  - [ ] One note shared.
  - [ ] Others stay private.
  - [ ] Read only.
  - [ ] Withdrawal handled.
  - [ ] One link.
- **Test plan:** unit (shared note), manual script (share a note and open the link signed out).
- **Sources:** our design.
- **Baseline:** no rule covers a shared note at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23002 A note on a listing the publisher withdrew

- **Parent / sub-features:** child of MKT-23000, children MKT-23002.1 (the withdrawal), MKT-23002.2 (the reader), MKT-23002.3 (limits)
- **What it does:** Keeps a reader's own note when the item is withdrawn, and never leaves it looking like the listing is still there.
- **Rules and edge cases:**
  - 1. A note on a withdrawn listing stays with the reader and the app never deletes it, on the rule in MKT-9900.
  - 2. The app never shows the note as if the item could still be installed, on the rule in MKT-19802.
  - 3. A reader who opens the note sees the item's own name and that it is gone.
  - 4. The app never puts a withdrawn listing back in the reader's own saved items as a live one, on the rule in MKT-19200.
  - 5. A note's own words are never changed by the withdrawal.
  - 6. The app never tells the publisher that a reader kept a note, on the rule in MKT-23000.
  - 7. A publisher who lists the item again leaves the reader's own note on the old listing, on the rule in MKT-22703.
- **Data:** the reader's own note and the listing's own state.
- **API and events:** none.
- **UI:** the listing; states: withdrawn.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's state.
- **Dependencies:** MKT-23000.
- **Acceptance:**
  - [ ] Note kept.
  - [ ] Nothing shown as installable.
  - [ ] Name shown.
  - [ ] Saved items honest.
  - [ ] Publisher not told.
- **Test plan:** unit (note kept after withdrawal), manual script (withdraw an item and open a note on it).
- **Sources:** our design.
- **Baseline:** no rule covers a note on a withdrawn listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23003 A note and the item's own version

- **Parent / sub-features:** child of MKT-23000, children MKT-23003.1 (the version), MKT-23003.2 (the reader), MKT-23003.3 (limits)
- **What it does:** Keeps a note a reader wrote about one version readable when the item ships another, and never makes it look current.
- **Rules and edge cases:**
  - 1. A note written before a new version stays as written and the app never rewrites it, on the rule in MKT-11000.
  - 2. The app never shows the note as if it were about the new version.
  - 3. A reader who opens the note sees the version it was written against.
  - 4. The app never marks a note out of date on its own.
  - 5. A note the reader writes again after a version ships is its own note, on the rule in MKT-23000.
  - 6. The app never tells the publisher a reader's note mentions a version.
  - 7. A note about an item's own price stays as written after a price change, on the rule in MKT-22900.
- **Data:** the reader's own note and the item's own version.
- **API and events:** none.
- **UI:** the listing; states: note across a version.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's version.
- **Dependencies:** MKT-23000.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Version shown.
  - [ ] Not marked stale.
  - [ ] New note is its own.
  - [ ] Publisher not told.
- **Test plan:** unit (note and version), manual script (write a note and ship a version).
- **Sources:** our design.
- **Baseline:** no rule covers a note across a version at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23004 What a note never changes

- **Parent / sub-features:** child of MKT-23000, children MKT-23004.1 (the limits), MKT-23004.2 (the reader), MKT-23004.3 (limits)
- **What it does:** Keeps a note the reader's own writing, and never a change to the listing or to what anyone else sees.
- **Rules and edge cases:**
  - 1. A note never changes the listing's own version, price, or licence line, on the rule in MKT-11000.
  - 2. A note never appears in the item's own reviews, rating, or figure, on the rule in MKT-17600.
  - 3. A note never changes the item's own install count, on the rule in MKT-13200.
  - 4. A note never reaches the publisher or another reader, on the rule in MKT-23000.
  - 5. A note never changes what a search result shows, on the rule in MKT-19900.
  - 6. A note never changes the reader's own saved items beyond living beside the listing, on the rule in MKT-19200.
  - 7. A note never changes the reader's own refund window, on the rule in MKT-22600.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any note.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-23000.
- **Acceptance:**
  - [ ] Listing untouched.
  - [ ] Not in reviews.
  - [ ] Counts untouched.
  - [ ] Private.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change to the listing), manual script (write a note and read the listing's other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a note never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
