# 07.372 Design marketplace: a reader who needs another file format

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A buyer who downloads again is MKT-35900, a listing installed into a shared page is MKT-35500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37200 A reader who needs another file format

- **Parent / sub-features:** child of MKT-35900, children MKT-37200.1 (the format), MKT-37200.2 (the reader), MKT-37200.3 (limits)
- **What it does:** Says plainly which formats a listing comes in before a reader pays, and never promises a format the publisher has not shipped.
- **Rules and edge cases:**
  - 1. A listing names its own formats before a reader pays, on the rule in MKT-35900.
  - 2. The app never promises a format the publisher has not shipped, on the rule in MKT-37204.
  - 3. A reader who looks sees each format named, on the rule in MKT-37200.
  - 4. The app never changes the listing's own files for the list, on the rule in MKT-37200.
  - 5. A reader who buys sees the formats in their library, on the rule in MKT-37202.
  - 6. The app never counts a format as a separate listing, on the rule in MKT-37204.
  - 7. A reader who needs another one sees a plain way to ask the publisher, on the rule in MKT-37201.
- **Data:** the listing's own files.
- **API and events:** none.
- **UI:** the listing; states: formats listed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35900.
- **Acceptance:**
  - [ ] Formats named.
  - [ ] Nothing promised.
  - [ ] Listed before paying.
  - [ ] Files kept.
  - [ ] Asking offered.
- **Test plan:** unit (format path), manual script (open a listing that ships two formats).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a reader needing another file format.
- **Arabic and RTL:** Direction independent.

### MKT-37201 A publisher who ships a format a reader asked for

- **Parent / sub-features:** child of MKT-37200, children MKT-37201.1 (the ask), MKT-37201.2 (the publisher), MKT-37201.3 (limits)
- **What it does:** Lets a publisher add a format a reader asked for, and never charges that reader for it again.
- **Rules and edge cases:**
  - 1. A publisher adds a format a reader asked for, on the rule in MKT-35900.
  - 2. The app never charges an existing buyer again for a new format, on the rule in MKT-37204.
  - 3. A publisher who adds one sees which buyers asked, on the rule in MKT-37201.
  - 4. The app never changes the listing's own price for the format, on the rule in MKT-25600.
  - 5. A buyer who looks sees the new format in their library, on the rule in MKT-31000.
  - 6. The app never counts the new format as a new listing, on the rule in MKT-37204.
  - 7. A publisher who adds a second sees both listed, on the rule in MKT-37201.
- **Data:** the listing's own files.
- **API and events:** none.
- **UI:** the publisher's own page; states: format added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37200.
- **Acceptance:**
  - [ ] Format added.
  - [ ] Nobody charged again.
  - [ ] Askers named.
  - [ ] Price kept.
  - [ ] Both listed.
- **Test plan:** unit (add path), manual script (add a format and open a buyer's library).
- **Sources:** our design.
- **Baseline:** no rule covers shipping a format a reader asked for at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37202 A format a reader cannot open

- **Parent / sub-features:** child of MKT-37200, children MKT-37202.1 (the open), MKT-37202.2 (the reader), MKT-37202.3 (limits)
- **What it does:** Says plainly which app opens each format, and never leaves a reader with a file their machine cannot use.
- **Rules and edge cases:**
  - 1. Each format names the app that opens it, on the rule in MKT-35900.
  - 2. The app never leaves a reader guessing what opens a file, on the rule in MKT-37204.
  - 3. A reader who looks sees the app named beside the file, on the rule in MKT-37202.
  - 4. The app never changes the file's own contents for the note, on the rule in MKT-37202.
  - 5. A reader who needs another app sees a plain line about it, on the rule in MKT-37200.
  - 6. The app never counts the note as support, on the rule in MKT-37204.
  - 7. A reader who installs the app sees the file open, on the rule in MKT-37202.
- **Data:** the listing's own files.
- **API and events:** none.
- **UI:** the library; states: app named.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37200.
- **Acceptance:**
  - [ ] App named.
  - [ ] Nothing guessed.
  - [ ] Shown beside the file.
  - [ ] Files kept.
  - [ ] Line about another app.
- **Test plan:** unit (open path), manual script (download a format the machine cannot open).
- **Sources:** our design.
- **Baseline:** no rule covers a format a reader cannot open at commit 37105ab.
- **Arabic and RTL:** The note reads in the reader's own direction.

### MKT-37203 A format the publisher stops shipping

- **Parent / sub-features:** child of MKT-37200, children MKT-37203.1 (the end), MKT-37203.2 (the publisher), MKT-37203.3 (limits)
- **What it does:** Stops shipping a format for new buyers and keeps it for those who bought it, and never removes it from their library.
- **Rules and edge cases:**
  - 1. A stopped format stays in an earlier buyer's library, on the rule in MKT-35900.
  - 2. The app never removes a format from a buyer who already has it, on the rule in MKT-37204.
  - 3. A publisher who stops one sees which buyers keep it, on the rule in MKT-37203.
  - 4. The app never changes the listing's own price for the stop, on the rule in MKT-25600.
  - 5. A new buyer sees only the formats still shipped, on the rule in MKT-37200.
  - 6. The app never counts the stop as a retired listing, on the rule in MKT-37204.
  - 7. A publisher who ships it again sees it back for new buyers, on the rule in MKT-37203.
- **Data:** the listing's own files.
- **API and events:** none.
- **UI:** the publisher's own page; states: format stopped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37200.
- **Acceptance:**
  - [ ] Old buyers keep it.
  - [ ] Nothing removed.
  - [ ] Buyers named.
  - [ ] New buyers see the rest.
  - [ ] Shipping again works.
- **Test plan:** unit (stop path), manual script (stop a format and open an old buyer's library).
- **Sources:** our design.
- **Baseline:** no rule covers a format the publisher stops shipping at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37204 What a format never changes

- **Parent / sub-features:** child of MKT-37200, children MKT-37204.1 (the limits), MKT-37204.2 (the reader), MKT-37204.3 (limits)
- **What it does:** Keeps a format one shape of the same files, and never a change to the listing, its price or a buyer's own record.
- **Rules and edge cases:**
  - 1. A format never changes the listing's own price, on the rule in MKT-25600.
  - 2. A format never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A format never changes what a buyer paid, on the rule in MKT-37204.
  - 4. A format never changes the item's own other files, on the rule in MKT-37204.
  - 5. A format never changes the listing's own name, on the rule in MKT-37204.
  - 6. A format never changes the support period, on the rule in MKT-33300.
  - 7. A format never changes another buyer's own library, on the rule in MKT-37204.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any format.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37200.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Paid amounts kept.
  - [ ] Other files kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change), manual script (add a format and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a format never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
