# 07.360 Design marketplace: a listing whose preview is out of date

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A preview a reader looks at is MKT-35000, an update a publisher pushes is MKT-31900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36000 A listing whose preview is out of date

- **Parent / sub-features:** child of MKT-35000, children MKT-36000.1 (the preview), MKT-36000.2 (the publisher), MKT-36000.3 (limits)
- **What it does:** Marks a preview that no longer matches the item, and never shows a reader a picture of something they will not get.
- **Rules and edge cases:**
  - 1. A preview that no longer matches the item is marked, on the rule in MKT-35000.
  - 2. The app never shows a reader a picture of something they will not get, on the rule in MKT-36004.
  - 3. A publisher who ships an update sees the preview marked in plain words, on the rule in MKT-36000.
  - 4. The app never changes the item's own files to match the preview, on the rule in MKT-36000.
  - 5. A reader who looks sees the mark before they buy, on the rule in MKT-36002.
  - 6. The app never counts the mark as a fault in the item, on the rule in MKT-36004.
  - 7. A publisher who replaces the preview sees the mark gone, on the rule in MKT-36001.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: preview out of date.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35000.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] No misleading picture.
  - [ ] Publisher told.
  - [ ] Files kept.
  - [ ] Mark clears.
- **Test plan:** unit (preview path), manual script (push an update and look at the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a preview that no longer matches the item.
- **Arabic and RTL:** The mark reads in the reader's own direction.

### MKT-36001 A publisher who replaces a preview

- **Parent / sub-features:** child of MKT-36000, children MKT-36001.1 (the replacement), MKT-36001.2 (the publisher), MKT-36001.3 (limits)
- **What it does:** Lets a publisher put a new preview up, and never leaves the old one reachable by a link someone saved.
- **Rules and edge cases:**
  - 1. A publisher puts a new preview up, on the rule in MKT-35000.
  - 2. The app never leaves an old preview reachable by a saved link, on the rule in MKT-36004.
  - 3. A publisher who replaces sees the new one as readers see it, on the rule in MKT-36001.
  - 4. The app never changes the item's own files for a new preview, on the rule in MKT-36001.
  - 5. A reader who looks sees the new preview at once, on the rule in MKT-36000.
  - 6. The app never counts a new preview as an update, on the rule in MKT-31900.
  - 7. A publisher who replaces twice sees only the latest kept, on the rule in MKT-36001.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the publisher's own page; states: preview replaced.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36000.
- **Acceptance:**
  - [ ] New preview live.
  - [ ] Old link dead.
  - [ ] Shown as readers see it.
  - [ ] Files kept.
  - [ ] Latest kept.
- **Test plan:** unit (replace path), manual script (replace a preview and open an old preview link).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher replacing a preview at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36002 A reader who buys on the strength of an old preview

- **Parent / sub-features:** child of MKT-36000, children MKT-36002.1 (the buy), MKT-36002.2 (the reader), MKT-36002.3 (limits)
- **What it does:** Tells a reader plainly when the item changed after they looked, and never hides the difference from them.
- **Rules and edge cases:**
  - 1. A reader hears plainly when the item changed after they looked, on the rule in MKT-35000.
  - 2. The app never hides the difference from a reader, on the rule in MKT-36004.
  - 3. A reader who buys sees what changed in plain words, on the rule in MKT-36002.
  - 4. The app never changes what the reader paid for the notice, on the rule in MKT-36002.
  - 5. A reader who looks sees the item they get, on the rule in MKT-36000.
  - 6. The app never counts the notice as a fault in the reader, on the rule in MKT-36004.
  - 7. A reader who would rather not buy sees a plain way out before paying, on the rule in MKT-36002.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: changed since you looked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36000.
- **Acceptance:**
  - [ ] Change named.
  - [ ] Nothing hidden.
  - [ ] What changed shown.
  - [ ] Price kept.
  - [ ] Way out before paying.
- **Test plan:** unit (notice path), manual script (update an item between a reader looking and buying).
- **Sources:** our design.
- **Baseline:** no rule covers a reader buying on the strength of an old preview at commit 37105ab.
- **Arabic and RTL:** The notice reads in the reader's own direction.

### MKT-36003 A preview file the reader cannot load

- **Parent / sub-features:** child of MKT-36000, children MKT-36003.1 (the load), MKT-36003.2 (the reader), MKT-36003.3 (limits)
- **What it does:** Says plainly when a preview will not load, and never lets a broken preview look like a broken item.
- **Rules and edge cases:**
  - 1. A preview that will not load says so in plain words, on the rule in MKT-35000.
  - 2. The app never lets a broken preview look like a broken item, on the rule in MKT-36004.
  - 3. A reader who sees it can try once more, on the rule in MKT-36003.
  - 4. The app never keeps the reader's own view stuck on the failed load, on the rule in MKT-36003.
  - 5. A reader who reads on sees the listing's own words, on the rule in MKT-36000.
  - 6. The app never counts a failed load as a fault in the publisher, on the rule in MKT-36004.
  - 7. A reader who reports it sees one plain line of thanks, on the rule in MKT-36003.
- **Data:** the listing's own preview.
- **API and events:** none.
- **UI:** the listing; states: preview failed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Item not blamed.
  - [ ] Try again works.
  - [ ] Words readable.
  - [ ] Report acknowledged.
- **Test plan:** unit (failed load path), manual script (block the preview file and open the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a preview file the reader cannot load at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-36004 What a preview never changes

- **Parent / sub-features:** child of MKT-36000, children MKT-36004.1 (the limits), MKT-36004.2 (the reader), MKT-36004.3 (limits)
- **What it does:** Keeps a preview a picture of an item, and never a change to the item, its price or what a buyer gets.
- **Rules and edge cases:**
  - 1. A preview never changes the item's own files, on the rule in MKT-36004.
  - 2. A preview never changes the listing's own price, on the rule in MKT-25600.
  - 3. A preview never changes the listing's own licence, on the rule in MKT-26200.
  - 4. A preview never changes what a buyer gets, on the rule in MKT-36004.
  - 5. A preview never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A preview never changes another listing's own preview, on the rule in MKT-36004.
  - 7. A preview never changes the publisher's own name, on the rule in MKT-36004.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any preview.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36000.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Buyer files kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change), manual script (change a preview and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a preview never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
