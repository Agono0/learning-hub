# 07.326 Design marketplace: a reader who reads the notes before updating

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An update a publisher pushes to a bought listing is MKT-31900, an item its publisher stops updating is MKT-17500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32600 A reader who reads the notes before updating

- **Parent / sub-features:** child of MKT-31900, children MKT-32600.1 (the notes), MKT-32600.2 (the reader), MKT-32600.3 (limits)
- **What it does:** Shows a reader what changed in a new version before they take it, and never updates their copy without their yes.
- **Rules and edge cases:**
  - 1. A reader sees what changed before they update, on the rule in MKT-31900.
  - 2. The app never updates a reader's own copy without their yes, on the rule in MKT-32604.
  - 3. A reader who reads the notes sees them in the publisher's own words, on the rule in MKT-32600.
  - 4. The app never rewrites a publisher's own notes, on the rule in MKT-32600.
  - 5. A reader who updates sees the new version in their own library, on the rule in MKT-32602.
  - 6. The app never counts a read of the notes as an update, on the rule in MKT-32604.
  - 7. A reader who says no keeps the version they have, on the rule in MKT-32601.
- **Data:** the listing's own version notes.
- **API and events:** none.
- **UI:** the reader's own library; states: notes shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31900.
- **Acceptance:**
  - [ ] Notes first.
  - [ ] Nothing updated unasked.
  - [ ] Publisher words kept.
  - [ ] New version in library.
  - [ ] Saying no keeps the old.
- **Test plan:** unit (notes path), manual script (read the notes and update, then decline on another item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers reading version notes before updating.
- **Arabic and RTL:** The notes read in each reader's own direction.

### MKT-32601 A reader who stays on the version they have

- **Parent / sub-features:** child of MKT-32600, children MKT-32601.1 (the old version), MKT-32601.2 (the reader), MKT-32601.3 (limits)
- **What it does:** Keeps a reader's own copy on the version they have, and says plainly when the publisher stops supporting it.
- **Rules and edge cases:**
  - 1. A reader who declines an update keeps the version they have, on the rule in MKT-31900.
  - 2. The app never removes a version a reader declined to leave, on the rule in MKT-32604.
  - 3. A reader who stays sees one plain line when the publisher stops supporting it, on the rule in MKT-32601.
  - 4. The app never changes the version a reader has without their yes, on the rule in MKT-32601.
  - 5. A publisher who stops supporting a version sees no reader's own names, on the rule in MKT-17500.
  - 6. The app never counts a declined update as a refund, on the rule in MKT-32604.
  - 7. A reader who updates later sees the newest version, on the rule in MKT-32601.
- **Data:** the reader's own version.
- **API and events:** none.
- **UI:** the reader's own library; states: old version kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32600.
- **Acceptance:**
  - [ ] Old version kept.
  - [ ] Nothing removed.
  - [ ] Unsupported stated.
  - [ ] No names to publisher.
  - [ ] Later update works.
- **Test plan:** unit (decline path), manual script (decline an update and wait for the publisher to stop support).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who stays on their version at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-32602 A reader who updates and loses a setting

- **Parent / sub-features:** child of MKT-32600, children MKT-32602.1 (the setting), MKT-32602.2 (the reader), MKT-32602.3 (limits)
- **What it does:** Keeps a reader's own settings across an update where it can, and says plainly when it could not.
- **Rules and edge cases:**
  - 1. A reader's own settings carry across an update where they can, on the rule in MKT-31900.
  - 2. The app never makes up a setting a reader never chose, on the rule in MKT-32604.
  - 3. A reader who loses a setting sees one plain line naming it, on the rule in MKT-32602.
  - 4. The app never changes the reader's own other settings for an update, on the rule in MKT-32602.
  - 5. A publisher who reads the notes sees nothing about a reader's own settings, on the rule in MKT-32600.
  - 6. The app never counts a lost setting as a refund reason on its own, on the rule in MKT-32604.
  - 7. A reader who sets it again sees it kept for the next update, on the rule in MKT-32602.
- **Data:** the reader's own settings.
- **API and events:** none.
- **UI:** the reader's own library; states: setting lost.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32600.
- **Acceptance:**
  - [ ] Settings carried where possible.
  - [ ] Nothing invented.
  - [ ] Lost setting named.
  - [ ] Other settings kept.
  - [ ] Setting kept next time.
- **Test plan:** unit (setting path), manual script (update an item with two settings and one lost).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who loses a setting in an update at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-32603 Notes a publisher writes with no change

- **Parent / sub-features:** child of MKT-32600, children MKT-32603.1 (the empty notes), MKT-32603.2 (the reader), MKT-32603.3 (limits)
- **What it does:** Says plainly when a new version carries no notes, and never writes notes on the publisher's behalf.
- **Rules and edge cases:**
  - 1. A version with no notes says so in one plain line to a reader, on the rule in MKT-31900.
  - 2. The app never writes notes for a publisher, on the rule in MKT-32604.
  - 3. A reader who sees the line can still read what the version changed, on the rule in MKT-32603.
  - 4. The app never hides a version with no notes from a reader, on the rule in MKT-32603.
  - 5. A publisher who sends no notes sees one plain line that readers will see that, on the rule in MKT-32600.
  - 6. The app never counts an empty note as a broken update, on the rule in MKT-32604.
  - 7. A publisher who adds notes later sees them shown, on the rule in MKT-32603.
- **Data:** the listing's own version notes.
- **API and events:** none.
- **UI:** the reader's own library; states: no notes.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing written for the publisher.
  - [ ] Version still readable.
  - [ ] Publisher warned.
  - [ ] Later notes shown.
- **Test plan:** unit (empty notes path), manual script (update an item whose version has no notes).
- **Sources:** our design.
- **Baseline:** no rule covers notes a publisher writes with no change at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-32604 What version notes never change

- **Parent / sub-features:** child of MKT-32600, children MKT-32604.1 (the limits), MKT-32604.2 (the reader), MKT-32604.3 (limits)
- **What it does:** Keeps notes a description of a version, and never a change to a price, a licence or a reader's own copy.
- **Rules and edge cases:**
  - 1. Notes never change a price a buyer already paid, on the rule in MKT-25600.
  - 2. Notes never change the listing's own licence, on the rule in MKT-27800.
  - 3. Notes never change a reader's own copy of the item, on the rule in MKT-32604.
  - 4. Notes never change a reader's own refund window, on the rule in MKT-22600.
  - 5. Notes never change what a search finds about the item, on the rule in MKT-28900.
  - 6. Notes never change another publisher's own listing, on the rule in MKT-32604.
  - 7. Notes never change what the marketplace stores about a reader, on the rule in MKT-32604.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any notes.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32600.
- **Acceptance:**
  - [ ] Paid prices kept.
  - [ ] Licence kept.
  - [ ] Copies kept.
  - [ ] Refund window kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (write notes and compare a buyer's copy).
- **Sources:** our design.
- **Baseline:** no rule covers what version notes never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
