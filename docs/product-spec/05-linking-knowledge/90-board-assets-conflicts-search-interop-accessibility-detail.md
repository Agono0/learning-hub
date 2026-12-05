# 05.90 State and error detail for board assets, board conflicts, board search and board interop accessibility

**Status:** reachable - `packages/db/src/repos/search.ts` exists and the import graph reaches it; `packages/db/tests/search-scoped.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens KNW-227, KNW-228, KNW-229 and KNW-230. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/obsidian-inventory-02-canvas.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-227 to 230 give the main rules; asset reference counts, conflict resolution, board indexing and conflict view accessibility are not written out.

### KNW-1060 [ ] Asset limits and dedupe

- **Parent / sub-features:** deepens KNW-227. Children .1 rules, .2 states, .3 errors.
- **What it does:** The per image limit is the workspace asset limit, and the board menu shows the board total with the largest three images named, per KNW-227 rule 1.
- **Rules and edge cases:**
  1. The per image limit is the workspace asset limit, and the board menu shows the board total with the largest three images named, per KNW-227 rule 1.
  2. Images are deduplicated by sha256 within the workspace, per rule 2.
  3. Pasting the same screenshot twice stores it once and each node keeps its own reference.
  4. The same bytes in two workspaces are stored twice.
  5. A failed upload leaves no asset row and no node, per rule 7.
  6. The error states whether size, type or network was the cause.
  7. A retry after a network failure starts a new upload.
  8. The board total counts a deduplicated image once.
- **Data:** none new.
- **API and events:** POST upload board image.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-227
- **Acceptance:**
  - [ ] Dedupe by hash.
  - [ ] Failure leaves nothing.
  - [ ] Cause named.
- **Test plan:** asset limit tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1061 [ ] Reference counts and cleanup

- **Parent / sub-features:** deepens KNW-227. Children .1 rules, .2 states, .3 errors.
- **What it does:** Removing a node decrements the asset reference count, per KNW-227 rule 3.
- **Rules and edge cases:**
  1. Removing a node decrements the asset reference count, per KNW-227 rule 3.
  2. An asset is orphaned only at zero and removed after 30 days, a labeled proposal.
  3. A snapshot keeps its asset references for the retention window, per rule 4.
  4. A template duplicate shares images by reference, per rule 5.
  5. A cleanup run reports freed bytes per board, per rule 6.
  6. The board menu shows the freed amount for its own images.
  7. An orphan restored by undo within 30 days returns without re-upload.
  8. Cleanup never removes an asset referenced by a snapshot in retention.
- **Data:** none new.
- **API and events:** none; cleanup job.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-227
- **Acceptance:**
  - [ ] Zero count orphan.
  - [ ] Snapshot keeps asset.
  - [ ] Freed bytes shown.
- **Test plan:** reference count tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1062 [ ] Per item merge and conflicts

- **Parent / sub-features:** deepens KNW-228. Children .1 rules, .2 states, .3 errors.
- **What it does:** Node and edge changes merge per item by id, per KNW-228 rule 1.
- **Rules and edge cases:**
  1. Node and edge changes merge per item by id, per KNW-228 rule 1.
  2. A conflict is raised only when the same property of the same item changed on both sides, per rule 2.
  3. The conflict names the property.
  4. A merge never reorders the edge list, per rule 3.
  5. Two people adding different nodes merge with no conflict.
  6. Two people moving the same node to different places conflict on position.
  7. Two edits to different properties of one node merge.
  8. A conflict check runs on sync and shows no result when none exist.
- **Data:** none new.
- **API and events:** none; sync path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-228
- **Acceptance:**
  - [ ] Per item merge.
  - [ ] Property named.
  - [ ] Edge order stable.
- **Test plan:** merge tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1063 [ ] Delete conflicts and resolution

- **Parent / sub-features:** deepens KNW-228. Children .1 rules, .2 states, .3 errors.
- **What it does:** A delete against an edit keeps the node and marks it restored from a conflict, per KNW-228 rule 4.
- **Rules and edge cases:**
  1. A delete against an edit keeps the node and marks it restored from a conflict, per KNW-228 rule 4.
  2. The conflict view shows both versions side by side with differing items highlighted, per rule 5.
  3. Keep mine, keep theirs and keep both as two nodes are offered.
  4. Keep both gives the second node a new id and offsets it a labeled proposal of 24 pixels.
  5. A board with an unresolved conflict shows a badge in the board menu and the page embed, per rule 6.
  6. The board stays readable and editable with a conflict.
  7. Resolution is one action per conflict and one undo step for the whole resolution, per rule 7.
  8. A resolution that fails leaves the conflict open and shows the reason.
- **Data:** none new.
- **API and events:** POST resolve board conflict.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** KNW-228
- **Acceptance:**
  - [ ] Delete keeps node.
  - [ ] Keep both makes two.
  - [ ] One undo step.
- **Test plan:** conflict resolution tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1064 [ ] Indexed content and access

- **Parent / sub-features:** deepens KNW-229. Children .1 rules, .2 states, .3 errors.
- **What it does:** The index covers board name, text nodes, sticky notes and edge labels, per KNW-229 rule 1.
- **Rules and edge cases:**
  1. The index covers board name, text nodes, sticky notes and edge labels, per KNW-229 rule 1.
  2. Image bytes and OCR text are not indexed unless OCR is on for the board.
  3. A node on a board the viewer cannot read is never indexed for that viewer, per rule 4.
  4. A shared board indexes only the readable part.
  5. Board text uses the same Arabic normalization as pages, per rule 5.
  6. A search without diacritics finds a node with them.
  7. Deleting a node removes its text within one index cycle, per rule 7.
  8. A result never opens a node that no longer exists.
- **Data:** none new.
- **API and events:** GET search results.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/repos/search.ts` (existing).
- **Dependencies:** KNW-229
- **Acceptance:**
  - [ ] Normalized match.
  - [ ] Access scoped.
  - [ ] Deleted removed.
- **Test plan:** board index tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1065 [ ] Result rows, open and large boards

- **Parent / sub-features:** deepens KNW-229. Children .1 rules, .2 states, .3 errors.
- **What it does:** A result row shows board name, node text as snippet and the group or cluster, per KNW-229 rule 2.
- **Rules and edge cases:**
  1. A result row shows board name, node text as snippet and the group or cluster, per KNW-229 rule 2.
  2. Opening a result zooms to the node, selects it and marks it for 2 seconds, per rule 3.
  3. The board is not re-laid out to open a result.
  4. Opening a result for a node inside a collapsed group expands the group first.
  5. A board over 5,000 nodes indexes in the background, per rule 6.
  6. The result states that board indexing is in progress.
  7. Partial results are shown while indexing and labeled partial.
  8. A stale result for a deleted node shows a not found note once and is removed.
- **Data:** none new.
- **API and events:** GET search results.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/repos/search.ts` (existing).
- **Dependencies:** KNW-229
- **Acceptance:**
  - [ ] Zoom and mark 2 seconds.
  - [ ] Large board in progress.
  - [ ] Group expands.
- **Test plan:** result open tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1066 [ ] Import, report and history accessibility

- **Parent / sub-features:** deepens KNW-230. Children .1 rules, .2 states, .3 errors.
- **What it does:** The import dialog names accepted formats and size in text, and the file input is a labelled button with types in its description, per KNW-230 rule 1.
- **Rules and edge cases:**
  1. The import dialog names accepted formats and size in text, and the file input is a labelled button with types in its description, per KNW-230 rule 1.
  2. The fidelity report is a table with a caption and a row per loss, read before the download action, per rule 2.
  3. The history panel is a list of versions with counts and times, each with a preview action, per rule 3.
  4. The preview is a labelled region with a close action.
  5. Closing the preview returns focus to its action.
  6. A report with no losses states that no information was lost.
  7. A screen reader reads each loss row with its reason.
  8. Focus on dialog open goes to the dialog heading.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` board view (new).
- **Dependencies:** KNW-230
- **Acceptance:**
  - [ ] Formats named in text.
  - [ ] Report before download.
  - [ ] Preview region labelled.
- **Test plan:** accessibility tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-1067 [ ] Conflict view, announcements and RTL

- **Parent / sub-features:** deepens KNW-230. Children .1 rules, .2 states, .3 errors.
- **What it does:** The conflict view is two labelled regions with differing items in a list between them, per KNW-230 rule 4.
- **Rules and edge cases:**
  1. The conflict view is two labelled regions with differing items in a list between them, per KNW-230 rule 4.
  2. The three resolution choices are radio buttons with descriptions.
  3. A restore or resolution is announced once with what changed and focus returns to the starting panel, per rule 5.
  4. Board text, labels and file names keep their own direction inside dialogs, per rule 6.
  5. An exported file never gains direction marks.
  6. Counts, sizes and times use interface numerals, per rule 7.
  7. A lost information percentage keeps a Latin decimal separator.
  8. At 200 percent zoom the conflict view stacks the versions vertically and keeps the choices visible, per rule 8.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` board view (new).
- **Dependencies:** KNW-230
- **Acceptance:**
  - [ ] Radio choices described.
  - [ ] Announced once.
  - [ ] Stacks at 200 percent.
- **Test plan:** conflict view and RTL tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` and `../research/gap3-rtl-arabic-locale.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
