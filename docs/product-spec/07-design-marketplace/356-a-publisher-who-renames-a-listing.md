# 07.356 Design marketplace: a publisher who renames a listing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item whose name another publisher uses is MKT-30400, an update a publisher pushes is MKT-31900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35600 A publisher who renames a listing

- **Parent / sub-features:** child of MKT-30400, children MKT-35600.1 (the rename), MKT-35600.2 (the publisher), MKT-35600.3 (limits)
- **What it does:** Lets a publisher change a listing's own name, and never breaks the links or the library entries that pointed at the old one.
- **Rules and edge cases:**
  - 1. A publisher changes a listing's own name, on the rule in MKT-30400.
  - 2. The app never breaks a link that pointed at the old name, on the rule in MKT-35604.
  - 3. A publisher who renames sees both names in plain words, on the rule in MKT-35600.
  - 4. The app never changes the item's own files for a rename, on the rule in MKT-35600.
  - 5. A buyer who looks sees the new name in their library, on the rule in MKT-35602.
  - 6. The app never counts a rename as a new listing, on the rule in MKT-35604.
  - 7. A publisher who renames twice sees the first name still findable, on the rule in MKT-35601.
- **Data:** the listing's own name.
- **API and events:** none.
- **UI:** the publisher's own page; states: renamed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30400.
- **Acceptance:**
  - [ ] Name changed.
  - [ ] Links still work.
  - [ ] Both names shown.
  - [ ] Files kept.
  - [ ] Old name findable.
- **Test plan:** unit (rename path), manual script (rename a listing and follow an old link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers renaming a listing.
- **Arabic and RTL:** The name reads in its own language and direction.

### MKT-35601 A name another publisher already uses

- **Parent / sub-features:** child of MKT-35600, children MKT-35601.1 (the clash), MKT-35601.2 (the publisher), MKT-35601.3 (limits)
- **What it does:** Says plainly when a new name is already in use, and never lets two listings share one name.
- **Rules and edge cases:**
  - 1. A name already in use says so in plain words, on the rule in MKT-30400.
  - 2. The app never lets two listings share one name, on the rule in MKT-35604.
  - 3. A publisher who sees it can pick another name, on the rule in MKT-35601.
  - 4. The app never changes the other listing's own name, on the rule in MKT-35601.
  - 5. A publisher who picks another sees it work at once, on the rule in MKT-35600.
  - 6. The app never counts a refused name as a taken one, on the rule in MKT-35604.
  - 7. A publisher who tries the same one again sees the same plain line, on the rule in MKT-35601.
- **Data:** the listing's own name.
- **API and events:** none.
- **UI:** the publisher's own page; states: name taken.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No shared names.
  - [ ] Another name possible.
  - [ ] Their listing kept.
  - [ ] Same line again.
- **Test plan:** unit (clash path), manual script (rename to a name another listing holds).
- **Sources:** our design.
- **Baseline:** no rule covers a new name another publisher uses at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-35602 A rename a buyer does not notice

- **Parent / sub-features:** child of MKT-35600, children MKT-35602.1 (the buyer), MKT-35602.2 (the buyer), MKT-35602.3 (limits)
- **What it does:** Tells buyers about a rename once, and never leaves them looking for an item under a name that no longer exists.
- **Rules and edge cases:**
  - 1. A buyer hears about a rename once, on the rule in MKT-30400.
  - 2. The app never leaves a buyer hunting an old name, on the rule in MKT-35604.
  - 3. A buyer who hears sees the old and the new name together, on the rule in MKT-35602.
  - 4. The app never changes the buyer's own item for the message, on the rule in MKT-35602.
  - 5. A buyer who searches the old name finds the item, on the rule in MKT-35600.
  - 6. The app never counts the message as an update, on the rule in MKT-35604.
  - 7. A buyer who hides such messages sees the new name in their library anyway, on the rule in MKT-35602.
- **Data:** the listing's own name.
- **API and events:** none.
- **UI:** the library; states: renamed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35600.
- **Acceptance:**
  - [ ] One message.
  - [ ] Nothing to hunt.
  - [ ] Both names shown.
  - [ ] Item kept.
  - [ ] Old name finds it.
- **Test plan:** unit (buyer path), manual script (rename a listing a reader owns).
- **Sources:** our design.
- **Baseline:** no rule covers a rename a buyer does not notice at commit 37105ab.
- **Arabic and RTL:** The names read in the buyer's own direction.

### MKT-35603 A rename that makes the listing look new

- **Parent / sub-features:** child of MKT-35600, children MKT-35603.1 (the look), MKT-35603.2 (the publisher), MKT-35603.3 (limits)
- **What it does:** Keeps a renamed listing's own reviews and buyer count, and never lets a rename wipe them.
- **Rules and edge cases:**
  - 1. A renamed listing keeps its own reviews, on the rule in MKT-30400.
  - 2. The app never lets a rename wipe a review or a buyer count, on the rule in MKT-35604.
  - 3. A publisher who renames sees the counts in plain words, on the rule in MKT-35603.
  - 4. The app never changes the reviews' own words for the rename, on the rule in MKT-35603.
  - 5. A reader who looks sees the same reviews under the new name, on the rule in MKT-35600.
  - 6. The app never counts a rename as a fresh listing, on the rule in MKT-35604.
  - 7. A publisher who renames back sees the counts as they were, on the rule in MKT-35603.
- **Data:** the listing's own name.
- **API and events:** none.
- **UI:** the listing; states: renamed with history.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35600.
- **Acceptance:**
  - [ ] Reviews kept.
  - [ ] Buyer count kept.
  - [ ] Counts shown.
  - [ ] Words kept.
  - [ ] Renaming back works.
- **Test plan:** unit (history path), manual script (rename a listing with three reviews).
- **Sources:** our design.
- **Baseline:** no rule covers a rename that would make a listing look new at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35604 What a rename never changes

- **Parent / sub-features:** child of MKT-35600, children MKT-35604.1 (the limits), MKT-35604.2 (the buyer), MKT-35604.3 (limits)
- **What it does:** Keeps a rename a change to a listing's own name, and never a change to its files, its price or a buyer's record.
- **Rules and edge cases:**
  - 1. A rename never changes the item's own files, on the rule in MKT-35604.
  - 2. A rename never changes the listing's own price, on the rule in MKT-25600.
  - 3. A rename never changes the listing's own licence, on the rule in MKT-26200.
  - 4. A rename never changes a buyer's own record of what they paid, on the rule in MKT-35604.
  - 5. A rename never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A rename never changes another listing's own name, on the rule in MKT-35604.
  - 7. A rename never changes the support period, on the rule in MKT-33300.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any rename.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35600.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Paid amounts kept.
  - [ ] Support kept.
- **Test plan:** unit (no stored change), manual script (rename a listing and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a rename never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
